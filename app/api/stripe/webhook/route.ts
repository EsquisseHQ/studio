import {db} from '../../../../lib/server'
import {stripeClient,confirmOrder} from '../../../../lib/studio-checkout'
import {stancerSelected,walletMode} from '../../../../lib/studio-wallet'
import {json} from '../../../../lib/api-http'

export const runtime='nodejs'
export async function POST(request:Request){
  const secret=process.env.STRIPE_WEBHOOK_SECRET
  const mode=walletMode()
  if(!secret || !mode || mode==='local'||stancerSelected())return json({},404)
  const stripe=stripeClient()
  let event
  try{
    event=stripe.webhooks.constructEvent(await request.text(),request.headers.get('stripe-signature')??'',secret)
  } catch {return json({},400)}
  if(event.livemode!==(mode==='live'))return json({},400)
  try {
    let order:string|undefined
    if(event.type==='checkout.session.completed'||event.type==='checkout.session.async_payment_succeeded'){
      const session=event.data.object
      order=session.metadata?.studio_order
      if(order && session.payment_status!=='paid')return json({})
    }else if(event.type==='charge.refunded'||event.type==='charge.dispute.created'){
      const intent=event.data.object.payment_intent
      if(typeof intent==='string'){
        const row=db().prepare('SELECT id FROM studio_orders WHERE mode=? AND intent=?').get(mode,intent)
        if(row)order=String(row.id)
      }
    }
    if(order && !await confirmOrder(db(),mode,order))return json({},503)
    return json({received:true})
  }catch{return json({},503)}
}
