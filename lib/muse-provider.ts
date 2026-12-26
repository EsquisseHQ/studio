import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {formatSize} from './image-formats'
import {outputSize} from './image-settings'
import {museModel, museSupplier, viaToAPIs} from './studio-image-models'
import {submitToAPIsMuse} from './toapis-muse'
import type {MuseMeter} from './muse-costs'
import type {Quote} from './types'
import {walletFor} from './studio-wallet'
import {demoSource,renderDemo} from './demo-render'

export function museSetup(userId:string|null) {
  if(walletFor(userId))return
  if (process.env.ESQUISSE_PUBLIC_ORIGIN) return {unavailable:'Muse is available in the local Studio only.'}
  const pilot = process.env.ESQUISSE_MUSE_PILOT_USER_ID?.trim() || process.env.ESQUISSE_NANO_PILOT_USER_ID?.trim()
  if (!userId || (pilot && pilot !== userId)) return {unavailable:'Sign in with the configured pilot account to generate.'}
  const needsKey = !(viaToAPIs ? process.env.TOAPIS_API_KEY : process.env.META_MODEL_API_KEY)?.trim()
  if (needsKey || !pilot) return {
    unavailable:needsKey ? (viaToAPIs ? 'Set TOAPIS_API_KEY in .env.local to enable Muse.' : 'Set META_MODEL_API_KEY in .env.local to enable Muse.') : 'Set ESQUISSE_MUSE_PILOT_USER_ID in .env.local.',
    museSetup:{needsKey,needsPilot:!pilot}
  }
}

export function museUnavailable(userId:string|null) {
  return museSetup(userId)?.unavailable
}

// https://dev.meta.ai/docs/muse-image — both endpoints return base64 in one response.
export async function submitMuse(quote:Quote,prompt:string,refs:{mimeType:string;data:string}[],userId:string,meter:MuseMeter) {
  const size = formatSize(museModel.id,quote.format)
  if (!size || !quote.settings || quote.api || quote.supplier!==museSupplier || museUnavailable(userId)) throw new Error('Invalid Muse request')
  if(quote.wallet!==walletFor(userId))throw Error('Studio mode changed')
  if(quote.wallet && quote.wallet!=='live') {
    const settings=quote.settings
    const [width,height]=outputSize(size==='reference'?[1024,1024]:size,settings.resolution)
    const source=await demoSource(refs.length?Buffer.from(refs[0].data,'base64'):undefined,false)
    const variations=[]
    for(let i=0;i<settings.count;i++){
      const data=await renderDemo(source,width,height,settings,'png',prompt,i,!!refs.length)
      variations.push({data,info:{width,height},requestId:undefined})
    }
    return {ok:true,...variations[0],variations:variations.slice(1)} as const
  }
  if (viaToAPIs) return submitToAPIsMuse(quote,prompt,refs,meter)
  const endpoint = refs.length ? 'edits' : 'generations'
  const response = await fetch('https://api.meta.ai/v1/images/'+endpoint,{
    method:'POST', redirect:'error', signal:AbortSignal.timeout(600_000),
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.META_MODEL_API_KEY!.trim()},
    body:JSON.stringify({
      model:museModel.id, prompt, n:quote.settings.count, output_format:'png',
      size:size==='reference'?'auto':outputSize(size,quote.settings.resolution).join('x'),
      safety_identifier:createHash('sha256').update('esquisse:'+userId).digest('hex'),
      ...(refs.length ? {images:refs.map(ref=>({image_url:'data:'+ref.mimeType+';base64,'+ref.data}))} : {})
    })
  })
  if (!response.ok) {
    // Keep provider details (including any echoed prompt) out of receipts and the UI.
    if (response.status===400) {
      const body = await response.json().catch(()=>null)
      if (body?.error?.code==='content_policy_violation')
        return {ok:false,error:'Meta moderated this request. Revise the prompt or references.'} as const
    }
    if ([400,401,402,403,404,413,422,429].includes(response.status))
      return {ok:false,error:'Meta rejected this request (HTTP '+response.status+').'} as const
    throw new Error('Unconfirmed Meta response')
  }
  const body = await response.json() as {data?:{b64_json:string}[]}
  if (!Array.isArray(body.data) || body.data.length > quote.settings.count) throw new Error('Invalid Muse response')
  if (!body.data.length) return {ok:false,error:'Meta returned no images.'} as const
  const requestId = response.headers.get('x-request-id') ?? undefined
  const [first,...variations] = await Promise.all(body.data.map(async image=>{
    // Preserve the original PNG and its provenance metadata.
    const data = Buffer.from(image.b64_json,'base64')
    const info = await sharp(data,{limitInputPixels:4_608_000}).metadata()
    if (info.format!=='png' || !info.width || !info.height) throw new Error('Invalid Muse image')
    return {ok:true,data,info,requestId} as const
  }))
  return {...first,variations}
}
