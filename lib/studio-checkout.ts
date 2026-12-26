import type {DatabaseSync} from 'node:sqlite'
import Stripe from 'stripe'
import {stancerSelected,type WalletMode} from './studio-wallet'
import {beginStancer} from './stancer'

export function stripeClient(){
  return new Stripe(process.env.STRIPE_SECRET_KEY!,{timeout:12000,maxNetworkRetries:1})
}

export async function beginCheckout(db:DatabaseSync,owner:string,mode:WalletMode,id:string,cents:number,origin:string){
  const created=Date.now()
  const stancer=mode!=='local'&&stancerSelected()
  if(stancer&&mode!=='test')throw Error('Stancer test only')
  db.prepare('INSERT INTO studio_orders(id,owner,mode,cents,created,session) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING')
    .run(id,owner,mode,cents,created,stancer?'stancer:pending:'+id:null)
  const order=db.prepare('SELECT * FROM studio_orders WHERE id=? AND owner=? AND mode=? AND cents=?').get(id,owner,mode,cents)
  if(!order || created-Number(order.created)>3600000)throw Error('Invalid order')
  if(mode==='local'){
    db.prepare('UPDATE studio_orders SET paid=? WHERE id=? AND paid IS NULL').run(created,id)
    return {paid:true}
  }
  if(stancer!==String(order.session).startsWith('stancer:'))throw Error('Provider changed')
  if(order.paid)return {paid:true}
  if(stancer)return beginStancer(db,id,cents,origin,String(order.session))
  const checkout=await stripeClient().checkout.sessions.create({
    mode:'payment',allowed_payment_method_types:['card'],adaptive_pricing:{enabled:false},client_reference_id:id,metadata:{studio_order:id},
    line_items:[{quantity:1,price_data:{currency:'usd',unit_amount:cents,product_data:{name:'Esquisse Studio · Muse'}}}],
    success_url:origin+'/top-up?order='+id,cancel_url:origin+'/top-up'
  },{idempotencyKey:'studio-'+id})
  if(checkout.livemode!==(mode==='live')||!checkout.url||new URL(checkout.url).origin!=='https://checkout.stripe.com')
    throw Error('Checkout unavailable')
  db.prepare('UPDATE studio_orders SET session=? WHERE id=? AND (session IS NULL OR session=?)').run(checkout.id,id,checkout.id)
  return {url:checkout.url}
}

// Re-read the payment from Stripe on both browser return and webhook delivery.
// No owner, quantity or amount is ever accepted from a redirect.
export async function confirmOrder(db:DatabaseSync,mode:WalletMode,id:string,owner?:string,client?:Stripe){
  const order=db.prepare('SELECT * FROM studio_orders WHERE id=? AND mode=?').get(id,mode)
  if(mode==='local'||!order?.session||(owner!==undefined && order.owner!==owner))return false
  if(!String(order.session).startsWith('cs_'))return false
  const session=await (client??stripeClient()).checkout.sessions.retrieve(String(order.session),{expand:['payment_intent.latest_charge']})
  const payment=session.payment_intent
  if(session.id!==order.session || session.client_reference_id!==id || session.metadata?.studio_order!==id ||
    session.livemode!==(mode==='live') || session.status!=='complete' || session.mode!=='payment' ||
    session.payment_status!=='paid' || session.currency!=='usd'||session.amount_total!==order.cents||
    !payment||typeof payment==='string'||payment.status!=='succeeded'||payment.amount_received!==order.cents||
    payment.currency!=='usd')return false
  const charge=payment.latest_charge
  if(!charge || typeof charge==='string'||!charge.paid || charge.payment_intent!==payment.id)return false
  const refunded=charge.disputed?Number(order.cents):charge.amount_refunded
  db.prepare(`UPDATE studio_orders SET paid=coalesce(paid,?),intent=?,refunded=max(refunded,?)
    WHERE id=? AND (intent IS NULL OR intent=?)`).run(Date.now(),payment.id,refunded,id,payment.id)
  return true
}
