import {setTimeout as delay} from 'node:timers/promises'
import sharp from 'sharp'
import type {Quote} from './types'
import type {MuseMeter,TaskBill} from './muse-costs'

// https://docs.toapis.com/docs/en/api-reference/images/muse-image-2/generation
const root = 'https://api.toapis.com/v1'
const jobs = '/images/generations'
type Reference = {mimeType:string; data:string}
type Task = {id:string; status:string; billing?:TaskBill; result?:{data?:{url:string}[]}}
class Rejected extends Error {}

function mediaUrl(value:string) {
  const url = new URL(value)
  if (url.protocol!=='https:' || url.username || url.password || url.port ||
    !['files.toapis.com','files.toapis.xyz'].includes(url.hostname)) throw Error('Unexpected image host')
  return url.href
}

async function download(value:string, signal:AbortSignal) {
  // Never send the API credential to the file host or follow a redirect.
  const response = await fetch(mediaUrl(value),{redirect:'error',signal,cache:'no-store'})
  if (!response.ok || !response.body) throw Error('Missing ToAPIs output')
  const reader=response.body.getReader()
  const parts:Uint8Array[]=[]
  let bytes=0
  for (;;) {
    const {value,done}=await reader.read()
    if(done) break
    bytes+=value.byteLength
    if(bytes>32*1024*1024) { await reader.cancel(); throw Error('Oversized image') }
    parts.push(value)
  }
  const raw=Buffer.concat(parts)
  const image=sharp(raw,{limitInputPixels:4_608_000})
  const info=await image.metadata()
  if(!['png','webp','jpeg'].includes(info.format) || !info.width || !info.height) throw Error('Invalid ToAPIs image')
  const data=info.format==='png' ? raw : await image.png().toBuffer()
  return {data,info}
}

export async function submitToAPIsMuse(quote:Quote,prompt:string,refs:Reference[],meter:MuseMeter) {
  const key=process.env.TOAPIS_API_KEY?.trim()
  const settings=quote.settings
  if(!key || !settings || quote.supplier!=='ToAPIs' || quote.api || ![1,2,3,4].includes(settings.count)) throw Error('Invalid ToAPIs request')
  const {resolution,count}=settings
  const signal=AbortSignal.timeout(600_000)
  async function api(path:string,body?:FormData|string) {
    const response=await fetch(root+path,{
      method:body?'POST':'GET',body,signal,redirect:'error',cache:'no-store',
      headers:{Authorization:'Bearer '+key,...(typeof body==='string'?{'Content-Type':'application/json'}:{})}
    })
    if(!response.ok) {
      if(body && [400,401,402,403,404,413,422,429].includes(response.status))
        throw new Rejected('ToAPIs rejected this request (HTTP '+response.status+').')
      throw Error('Unconfirmed ToAPIs response')
    }
    return response.json()
  }
  async function upload(ref:Reference,index:number) {
    const form=new FormData()
    const file=new Blob([Buffer.from(ref.data,'base64')],{type:ref.mimeType})
    form.append('file',file,'reference-'+(index+1)+'.'+ref.mimeType.split('/')[1])
    return mediaUrl((await api('/uploads/images',form)).data.url)
  }
  let urls:string[]
  try { urls=await Promise.all(refs.map(upload)) }
  catch {
    for(let slot=1;slot<=count;slot++) meter.start(slot,true)
    return {ok:false,error:'ToAPIs could not upload the reference images.'} as const
  }

  // ToAPIs accepts n=1 only. Submit each slot once and only poll GET after submission.
  async function run(index:number) {
    meter.start(index+1)
    let task:Task=await api(jobs,JSON.stringify({
      model:'muse-image-2',prompt,n:1,size:quote.format==='Auto'?'auto':quote.format,
      resolution,client_business_id:quote.id+'-'+(index+1),
      ...(urls.length?{image_urls:urls}:{})
    }))
    const requestId=task.id
    if(typeof requestId!=='string'|| !/^[a-zA-Z0-9_-]+$/.test(requestId)) throw Error('Missing task ID')
    meter.record(index+1,requestId,task.billing)
    while(['queued','pending','in_progress'].includes(task.status)) {
      await delay(3000,undefined,{signal})
      task=await api(jobs+'/'+requestId)
      if(task.id!==requestId) throw Error('Task mismatch')
      meter.record(index+1,requestId,task.billing)
    }
    if(task.status==='failed') throw new Rejected('ToAPIs could not generate an image.')
    const url=task.result?.data?.[0]?.url
    if(task.status!=='completed'||!url) throw Error('Unconfirmed delivery')
    return {requestId,...await download(url,signal)}
  }
  const results=await Promise.allSettled(Array.from({length:count},(_,i)=>run(i)))
  const [first,...variations]=results.flatMap(r=>r.status==='fulfilled'?[r.value]:[])
  if(first) return {ok:true,...first,variations} as const
  if(results[0].status==='rejected' && results.every(r=>r.status==='rejected' && r.reason instanceof Rejected))
    return {ok:false,error:String(results[0].reason.message)} as const
  throw Error('Check ToAPIs before trying again')
}
