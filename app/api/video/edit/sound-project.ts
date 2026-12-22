import {z} from 'zod'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdtemp,writeFile,unlink,rmdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const run=promisify(execFile)
const count=z.number().int().min(0).max(4)
const schema=z.object({engine:z.literal('mirelo'),tool:z.literal('sfx'),effects:count,music:count,text:z.string().trim().max(2000),
  mix:z.enum(['separate','mixed','effects'])}).refine(v=>v.effects+v.music>0)
export function soundJobs(options:unknown,video_url:string,duration:number){
  const s=schema.parse(options)
  const jobs:{path:string;label:string;input:Record<string,unknown>}[]=[]
  if(s.effects)jobs.push({path:'mirelo-ai/sfx2.0/video-to-audio',label:'SFX',input:{
    video_url,duration,num_samples:s.effects,text_prompt:s.text||undefined,preserve_speech:s.mix==='mixed',
    return_speech:s.mix==='separate',upload_audio_format:'mp3'
  }})
  for(let n=s.music;n>0;n-=3)jobs.push({path:'sonilo/v1.1/video-to-music',label:'Music',input:{
    video_url,num_samples:Math.min(3,n),prompt:s.text||undefined
  }})
  return jobs
}

async function probe(file:File){
  const directory=await mkdtemp(join(tmpdir(),'esquisse-media-'))
  const path=join(directory,'video')
  try{
    await writeFile(path,new Uint8Array(await file.arrayBuffer()))
    const {stdout}=await run('ffprobe',['-v','error','-protocol_whitelist','file','-format_whitelist','mov,matroska,webm','-select_streams','v:0','-show_entries','stream=codec_type:format=duration','-of','json',path],{windowsHide:true,timeout:15000})
    const meta=JSON.parse(stdout)
    return meta.streams?.length?Number(meta.format.duration):0
  }finally{await unlink(path).catch(()=>{});await rmdir(directory).catch(()=>{})}
}
function check(value:string,upload=false){
  const u=new URL(value)
  if(u.protocol!=='https:'||u.port||u.username||u.password||!(
    u.hostname==='fal.media'||u.hostname.endsWith('.fal.media')||u.hostname.endsWith('.fal.ai')||
    u.hostname==='di3otfzjg1gxa.cloudfront.net'||u.hostname==='storage.googleapis.com'&&(upload||u.pathname.startsWith('/falserverless/'))||
    upload&&u.hostname.endsWith('.amazonaws.com')
  ))throw Error('Unsupported media origin.')
  return u
}
export async function soundProject(file:File,options:unknown,cancel:AbortSignal){
  const s=schema.parse(options)
  const duration=await probe(file)
  if(!Number.isFinite(duration)||duration<1||duration>600)return Response.json({error:'Choose a video from 1 second to 10 minutes.'},{status:422})
  const signal=AbortSignal.any([cancel,AbortSignal.timeout(600000)])
  async function post(url:string,input:unknown){
    const res=await fetch(url,{signal,method:'POST',redirect:'error',headers:{Authorization:'Key '+process.env.FAL_KEY,'Content-Type':'application/json'},body:JSON.stringify(input)})
    if(!res.ok)throw Error('Provider failed.')
    return res.json()
  }
  const storage=await post('https://rest.alpha.fal.ai/storage/upload/initiate?storage_type=fal-cdn-v3',{
    content_type:file.type,file_name:file.type==='video/webm'?'clip.webm':file.type==='video/quicktime'?'clip.mov':'clip.mp4'
  })
  const src=check(storage.file_url)
  const put=await fetch(check(storage.upload_url,true),{signal,method:'PUT',body:file,headers:{'Content-Type':file.type},redirect:'error'})
  if(!put.ok)throw Error('Upload failed.')
  const parts=new FormData()
  let music=0,effects=0
  async function append(name:string,asset:{url:string}){
    const res=await fetch(check(asset.url),{signal,redirect:'error'})
    if(!res.ok)throw Error('Missing media.')
    const ext=name.startsWith('Music')?'m4a':'mp3'
    const blob=await res.blob()
    if(!blob.size)throw Error('Empty media.')
    parts.append(name,blob.slice(0,blob.size,ext==='mp3'?'audio/mpeg':'audio/mp4'),name+'.'+ext)
  }
  try{
    for(const job of soundJobs(s,src.href,duration)){
      const result=await post('https://fal.run/'+job.path,job.input)
      if(job.label==='SFX'){
        for(const item of result.audio)await append('SFX '+(++effects),item)
        if(result.speech?.audio)await append('Speech',result.speech.audio)
        if(result.speech?.outcome==='failed')parts.set('warning','Speech separation failed. Your effects are available.')
      }else for(const item of result.audios)await append('Music '+(++music),item)
    }
    if(music!==s.music||effects!==s.effects)throw Error('Incomplete result.')
  }catch{
    if(!parts.has('SFX 1')&&!parts.has('Music 1'))throw Error('No tracks returned.')
    parts.set('warning','Only part of this project was received. Check fal history before retrying.')
  }
  return new Response(parts,{headers:{'Cache-Control':'private, no-store'}})
}
