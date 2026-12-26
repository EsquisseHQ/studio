import {createHmac,timingSafeEqual} from 'node:crypto'
import type {DatabaseSync} from 'node:sqlite'
import {z} from 'zod'

const intentId=/^pi_[A-Za-z0-9]{24}$/
const paymentId=/^paym_[A-Za-z0-9]{24}$/
const intentSchema=z.object({
  id:z.string().regex(intentId),order_id:z.string(),amount:z.int(),currency:z.literal('usd'),
  url:z.url(),status:z.string(),payment:z.string().regex(paymentId).nullish()
})
const refundSchema=z.object({
  refunds:z.array(z.object({id:z.string(),amount:z.int().positive(),payment:z.string(),
    currency:z.literal('usd'),status:z.string()})).max(99)
})
// A full page may be incomplete. Never credit on a truncated report.
const disputeSchema=z.object({disputes:z.array(z.unknown())})

async function request(path:string,body?:object,key?:string):Promise<unknown>{
  const secret=process.env.STANCER_SECRET_KEY?.trim()
  if(!secret?.startsWith('stest_'))throw Error('Stancer test key required')
  const response=await fetch('https://api.stancer.com/v2/payment_intents/'+path,{
    method:body?'POST':'GET',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000),
    headers:{Authorization:'Basic '+Buffer.from(secret+':').toString('base64'),
      ...(key?{'Idempotency-Key':key,'Content-Type':'application/json'}:{})},
    body:body?JSON.stringify(body):undefined
  })
  if(!response.ok)throw Error('Stancer unavailable')
  return response.json()
}

export async function beginStancer(db:DatabaseSync,id:string,cents:number,origin:string,session:string){
  const existing=session.slice('stancer:'.length)
  if(existing!=='pending:'+id && !intentId.test(existing))throw Error('Invalid checkout')
  const raw=intentId.test(existing)?await request(existing):await request('',{
    amount:cents,currency:'usd',order_id:id,description:'Esquisse Studio · Muse',
    return_url:origin+'/top-up?order='+id,methods_allowed:['card'],capture:true,threeds:'required'
  },id)
  const intent=intentSchema.parse(raw)
  const link=new URL(intent.url)
  if(intent.order_id!==id || intent.amount!==cents || link.origin!=='https://payment.stancer.com' ||
     link.username || link.password || link.pathname!=='/payment_intents/'+intent.id ||
     (intentId.test(existing)&&existing!==intent.id))throw Error('Invalid Stancer checkout')
  const ref='stancer:'+intent.id
  const result=db.prepare(`UPDATE studio_orders SET session=? WHERE id=? AND mode='test'
    AND session IN (?,?)`).run(ref,id,session,ref)
  if(!result.changes)throw Error('Order changed')
  if(intent.status==='captured')return {url:origin+'/top-up?order='+id}
  return {url:link.href}
}

// Only API data can settle a stored test order. Webhooks and browser redirects
// are triggers to re-read the intent, never evidence of a successful payment.
export async function syncStancer(db:DatabaseSync,id:string,owner?:string){
  const order=db.prepare("SELECT * FROM studio_orders WHERE id=? AND mode='test'").get(id)
  if(!order || (owner!==undefined&&owner!==order.owner))return {paid:false}
  const ref=String(order.session).slice('stancer:'.length)
  if(!intentId.test(ref)||order.session!=='stancer:'+ref)return {paid:false}
  const intent=intentSchema.parse(await request(ref))
  if(intent.id!==ref||intent.order_id!==id||intent.amount!==order.cents)throw Error('Order mismatch')
  if(intent.status!=='captured'){
    return {paid:false,pending:['authorized','processing','require_authorization','require_authentication'].includes(intent.status)}
  }
  if(!intent.payment)throw Error('Missing payment reference')
  const [refunds,disputes]=await Promise.all([
    request(ref+'/refunds?limit=100').then(r=>refundSchema.parse(r).refunds),
    request(ref+'/disputes?limit=100').then(r=>disputeSchema.parse(r).disputes)
  ])
  let refunded=0
  for(const refund of refunds){
    if(refund.payment!==intent.payment)throw Error('Refund mismatch')
    if(refund.status==='refunded')refunded+=refund.amount
    else if(!['failed','not_honored'].includes(refund.status))return {paid:false,pending:true}
  }
  if(disputes.length)refunded=intent.amount
  const payment='stancer:'+intent.payment
  const result=db.prepare(`UPDATE studio_orders SET paid=coalesce(paid,?),intent=?,refunded=max(refunded,?)
    WHERE id=? AND session=? AND mode='test' AND (intent IS NULL OR intent=?)`)
    .run(Date.now(),payment,refunded,id,order.session,payment)
  if(!result.changes)throw Error('Payment changed')
  return {paid:true}
}

export function validStancerSignature(raw:string,header:string,secret:string){
  if(!/^(?:[0-9a-f]{2})+$/i.test(secret))return false
  const fields=Object.fromEntries(header.split(',').map(part=>part.trim().split('=')))
  if(!/^\d{10}$/.test(fields.t)||!/^[a-f0-9]{64}$/i.test(fields.v1))return false
  if(Math.abs(Date.now()/1000-Number(fields.t))>60)return false
  const expected=createHmac('sha256',Buffer.from(secret,'hex')).update(fields.t+'.'+raw).digest()
  return timingSafeEqual(expected,Buffer.from(fields.v1,'hex'))
}

export async function reconcileStancerEvent(db:DatabaseSync,event:unknown){
  const {type,data}=z.object({type:z.string(),data:z.object({id:z.string(),payment_intent:z.string().nullish(),
    payment:z.string().nullish()})}).parse(event)
  if(!/^(payment_intent|payment|refund|dispute)\./.test(type))return
  const ref=type.startsWith('payment_intent.')?data.id:data.payment_intent
  const payment=type.startsWith('payment.')?data.id:data.payment
  const row=db.prepare("SELECT id FROM studio_orders WHERE mode='test' AND (session=? OR intent=?)")
    .get(ref&&intentId.test(ref)?'stancer:'+ref:null,payment&&paymentId.test(payment)?'stancer:'+payment:null)
  if(row)await syncStancer(db,String(row.id))
}
