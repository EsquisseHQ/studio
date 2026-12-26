import {z} from 'zod'
import {authOrigin,getAuth} from '../../../../lib/auth'
import {requireAccount} from '../../../../lib/account-request'
import {json,apiError,readJson} from '../../../../lib/api-http'
import {db} from '../../../../lib/server'
import {isPilot,stancerSelected,unitMicros,walletFor,walletHistory,walletMode,walletSnapshot} from '../../../../lib/studio-wallet'
import {syncStancer} from '../../../../lib/stancer'
import {beginCheckout,confirmOrder} from '../../../../lib/studio-checkout'

export const runtime='nodejs'

export async function GET(request:Request){
  try{
    const owner=await requireAccount(request)
    const mode=walletFor(owner)
    if(!mode)return json({mode:null,pilot:walletMode()==='local'&&isPilot(owner)})
    const sql=db()
    const provider=mode==='local'?'local':stancerSelected()?'stancer':'stripe'
    const pending=provider==='stancer'?sql.prepare(`SELECT id FROM studio_orders WHERE owner=? AND mode='test'
      AND paid IS NULL AND session GLOB 'stancer:pi_*' ORDER BY created DESC LIMIT 10`).all(owner).map(row=>row.id):[]
    return json({provider,pending,...walletSnapshot(sql,owner,mode),history:walletHistory(sql,owner,mode),
      prices:[unitMicros('1K'),unitMicros('2K')]})
  }catch(error){return apiError(error)}
}

const body=z.discriminatedUnion('action',[
  z.object({action:z.literal('checkout'),id:z.uuid(),mode:z.enum(['local','test','live']),cents:z.int().min(500).max(10000)}).strict(),
  z.object({action:z.literal('confirm'),id:z.uuid()}).strict()
])

export async function POST(request:Request){
  try{
    const owner=await requireAccount(request)
    const mode=walletFor(owner)
    if(!mode)return json({error:'Wallet unavailable.'},403)
    const input=body.parse(await readJson(request,1024))
    if(mode==='live'){
      const session=await (await getAuth(request)).api.getSession({headers:request.headers})
      if(!session?.user.emailVerified||session.user.id!==owner)return json({error:'Verify your email first.'},403)
    }
    if(input.action==='confirm'){
      if(mode==='test'&&stancerSelected())return json(await syncStancer(db(),input.id,owner))
      return json({paid:await confirmOrder(db(),mode,input.id,owner)})
    }
    if(input.mode!==mode)return json({error:'Reload the wallet.'},409)
    return json(await beginCheckout(db(),owner,mode,input.id,input.cents,authOrigin(request)))
  }catch(error){return apiError(error)}
}
