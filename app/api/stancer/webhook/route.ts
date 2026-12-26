import {db} from '../../../../lib/server'
import {stancerSelected,walletMode} from '../../../../lib/studio-wallet'
import {reconcileStancerEvent,validStancerSignature} from '../../../../lib/stancer'
import {json,readText} from '../../../../lib/api-http'

export const runtime='nodejs'

export async function POST(request:Request){
  const secret=process.env.STANCER_WEBHOOK_SECRET
  if(!secret||!stancerSelected()||walletMode()!=='test')return json({},404)
  const raw=await readText(request,131072).catch(()=>null)
  if(!raw||!validStancerSignature(raw,request.headers.get('stancer-signature')??'',secret))return json({},400)
  try{
    await reconcileStancerEvent(db(),JSON.parse(raw))
    return json({received:true})
  }catch{return json({},503)}
}
