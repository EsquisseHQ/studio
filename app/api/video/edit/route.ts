import {soundProject} from './sound-project'
import {z} from 'zod'
import {accountId} from '../../../../lib/auth'
import {falUnavailable} from '../../../../lib/fal-provider'
import {providerJob} from './provider'
import {renderLocal,voiceTrack} from './local'

export const runtime='nodejs'
const error=(message:string,status=400)=>Response.json({error:message},{status})
async function dataUri(file:File){
  return 'data:'+file.type+';base64,'+Buffer.from(await file.arrayBuffer()).toString('base64')
}

function mediaUrl(asset:string|{url:string}){
  const url=new URL(typeof asset==='string'?asset:asset.url)
  const trusted=url.hostname==='fal.media'||url.hostname.endsWith('.fal.media')||
    (url.hostname==='storage.googleapis.com'&&url.pathname.startsWith('/falserverless/'))
  if(!trusted||url.protocol!=='https:'||url.port||url.username||url.password)throw Error()
  return url
}

async function remote(file:File|null,options:unknown,form:FormData,request:Request){
  const s=z.object({engine:z.string(),tool:z.string(),mask:z.boolean().optional()}).parse(options)
  if(form.get('confirm')!=='fal')return error('Review the provider before submitting.',403)
  const unavailable=falUnavailable(await accountId(request))
  if(unavailable)return error(unavailable,403)
  if(file&&file.size>32*1024*1024)return error('Choose a clip under 32 MB for fal.',413)
  if(s.engine==='mirelo'&&file)return soundProject(file,options,request.signal)
  if(file&&['seedance','flash'].includes(s.engine)&&!['video/mp4','video/quicktime'].includes(file.type))return error('Choose MP4 or MOV for Seedance.')
  if(s.engine==='flux'&&file?.type!=='video/mp4')return error('Choose an MP4 for FLUX.3.')
  const images:string[]=[],audio:string[]=[]
  let bytes=0
  for(const ref of form.getAll('reference')){
    if(!(ref instanceof File)||(bytes+=ref.size)>40000000)return error('References must total at most 40 MB.')
    if(['audio/wav','audio/x-wav','audio/mpeg','audio/mp3'].includes(ref.type)&&ref.size<=15000000)audio.push(await dataUri(ref))
    else if(['image/jpeg','image/webp','image/png'].includes(ref.type)&&ref.size<=5000000)images.push(await dataUri(ref))
    else return error('Invalid image or audio reference.')
  }
  const audioOnly=file?.type.startsWith('audio/')
  let media=file
  if(s.engine==='voice'&&file&&!audioOnly){
    try{media=await voiceTrack(file)}
    catch{return error('Choose a video with a playable audio track under ten minutes.',422)}
  }
  const video=media?await dataUri(media):''
  let job
  try{job=providerJob(options,video,images,audio,Number(form.get('shortEdge')))}
  catch(e){return error(e instanceof z.ZodError?'Check the selected video settings.':(e as Error).message)}
  const {path,input}=job
  const signal=AbortSignal.timeout(600000)
  const response=await fetch('https://fal.run/'+path,{method:'POST',signal,redirect:'error',
    headers:{Authorization:'Key '+process.env.FAL_KEY,'Content-Type':'application/json'},body:JSON.stringify(input)})
  if(!response.ok)return error('fal returned HTTP '+response.status+'. Check your fal history before retrying.',502)
  const result=await response.json()
  const asset=audioOnly||s.engine==='voice'?result.audio:s.engine==='birefnet'&&s.mask?result.mask_video:result.video
  const url=mediaUrl(asset)
  if(form.get('lipSync')==='confirm-sync-v2'&&['dubbing','seed-translation'].includes(s.engine)&&!audioOnly&&file){
    const dubbed=await fetch(url,{signal,redirect:'error'})
    if(!dubbed.ok)throw Error()
    const original=await dubbed.blob()
    try{
      const track=result.audio?mediaUrl(result.audio).href:await dataUri(await voiceTrack(new File([original],'dub.mp4')))
      const sync=await fetch('https://fal.run/fal-ai/sync-lipsync/v2',{
        method:'POST',signal,redirect:'error',
        headers:{Authorization:'Key '+process.env.FAL_KEY,'Content-Type':'application/json'},
        body:JSON.stringify({video_url:url.href,audio_url:track,model:'lipsync-2',sync_mode:'cut_off'})
      })
      if(!sync.ok)throw Error()
      const synced=await fetch(mediaUrl((await sync.json()).video),{signal,redirect:'error'})
      if(!synced.ok||!synced.body)throw Error()
      return new Response(synced.body,{headers:{'Cache-Control':'private, no-store','Content-Type':'video/mp4'}})
    }catch{
      return new Response(original,{headers:{'Cache-Control':'private, no-store','Content-Type':original.type.includes('webm')?'video/webm':'video/mp4','X-Esquisse-Sync':'incomplete'}})
    }
  }
  const output=await fetch(url,{signal,redirect:'error'})
  if(!output.ok||!output.body)throw Error()
  if(audioOnly){
    const wav=url.pathname.endsWith('.wav')||output.headers.get('content-type')?.includes('wav')
    return new Response(output.body,{headers:{'Content-Type':wav?'audio/wav':'audio/mpeg','Cache-Control':'private, no-store'}})
  }
  if(s.engine==='voice'&&file){
    const movie=await voiceTrack(file,await output.arrayBuffer())
    return new Response(movie,{headers:{'Content-Type':'video/mp4','Cache-Control':'private, no-store'}})
  }
  return new Response(output.body,{headers:{'Cache-Control':'private, no-store','Content-Type':url.pathname.endsWith('.webm')||output.headers.get('content-type')?.includes('webm')?'video/webm':'video/mp4'}})
}

export async function POST(request:Request){
  const host=request.headers.get('host')
  if(process.env.ESQUISSE_PUBLIC_ORIGIN||!host||!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)
    ||request.headers.get('origin')!=='http://'+host||request.headers.get('x-esquisse-client')!=='studio')
    return error('Open the local Studio to render this video.',403)
  const length=Number(request.headers.get('content-length'))
  if(!length||length>151*1024*1024)return error('The upload exceeds the local limit.',413)
  let cloud=false
  try{
    const form=await request.formData()
    const file=form.get('video')
    const options=JSON.parse(String(form.get('settings')))
    cloud=options?.engine!=='local'
    if(cloud&&options.tool==='effects')return await remote(null,options,form,request)
    if(file instanceof File&&file.size&&['audio/wav','audio/x-wav','audio/mpeg','audio/mp3','audio/mp4','audio/x-m4a'].includes(file.type)&&
      ['dubbing','voice'].includes(options.engine))return await remote(file,options,form,request)
    if(!(file instanceof File)||!file.size||!['video/mp4','video/quicktime','video/webm','video/x-m4v'].includes(file.type))
      return error('Choose an MP4, WebM or MOV video.')
    if(cloud)return await remote(file,options,form,request)
    return await renderLocal(file,options,request.signal)
  }catch(e){
    if(e instanceof z.ZodError||e instanceof SyntaxError)return error('Check the selected video settings.')
    if(cloud)return error('Delivery interrupted. Check your fal history before retrying.',502)
    if((e as NodeJS.ErrnoException).code==='ENOENT')return error('Install FFmpeg and ffprobe on the local Studio server.',503)
    return error('Could not render this clip. Check its format and length, or try a smaller video.',422)
  }
}
