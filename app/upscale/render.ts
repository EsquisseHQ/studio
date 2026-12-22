import {asBlob,surface} from '../image/edit/projects'

export type Size={width:number,height:number}
export const profiles:Record<string,[number,number,string]>={
  Standard:[30,20,'Balanced detail for everyday photos.'],
  'High Fidelity v2':[55,10,'Preserve subtle textures in detailed images.'],
  'Text Refine':[85,5,'Crisp lettering, labels and fine edges.'],
  'Art & CG':[60,30,'Clean lines for illustrations and graphics.'],
  'Low res':[45,65,'Smooth compression artifacts in small images.']
}
export const models={
  'ByteDance Upscale':'Smooth resizing to 2K or 4K.',
  Topaz:'General-purpose sharpening and denoising.',
  'Topaz Generative':'Stronger local contrast and texture.',
  'Topaz Video':'Adjust contrast and colour for video.',
  'FLUX.3 Upscale':'Choose a precise or creative look.'
}
export type Model=keyof typeof models
export const videoLooks:Record<string,Record<string,string>>={
  'ByteDance Upscale':{Common:'contrast(1.02)',AIGC:'saturate(1.08) contrast(1.04)','Short Series':'contrast(1.07) brightness(1.03)',UGC:'brightness(1.05) saturate(1.05)','Old Film':'sepia(.14) contrast(1.1)'},
  'Topaz Video':{'Starlight Precise':'contrast(1.03)',Proteus:'contrast(1.08) saturate(1.05)',Artemis:'brightness(1.04)',Iris:'saturate(1.09)',Rhea:'contrast(1.06)',Gaia:'saturate(1.13) contrast(1.07)',Theia:'contrast(1.12)'},
  'FLUX.3 Upscale':{Precise:'contrast(1.01)',Creative:'contrast(1.1) saturate(1.14)'}
}
export function fits({width,height}:Size,n:number){
  return Math.max(width,height)*n<=8192&&width*height*n*n<=33554432
}
export function defaults(size:Size,video:boolean,model:Model=video?'ByteDance Upscale':'Topaz'){
  return {model,scale:fits(size,2)?2:1,target:video&&model!=='FLUX.3 Upscale'?1920:2048,fps:30,
    preset:video?Object.keys(videoLooks[model])[0]:'Standard',sharp:30,denoise:20,face:false,creativity:0,strength:80}
}
export type Settings=ReturnType<typeof defaults>
export function dimensions(source:Size,video:boolean,s:Settings){
  const k=video||s.model==='ByteDance Upscale'?s.target/Math.max(source.width,source.height):s.scale
  const side=(n:number)=>video?Math.max(2,Math.round(n*k/2)*2):Math.max(1,Math.round(n*k))
  return {width:side(source.width),height:side(source.height)}
}
type Job={signal:AbortSignal,progress:(value:number)=>void}
export async function enlarge(img:HTMLImageElement,size:Size,s:Settings,{signal,progress}:Job){
  const {width:w,height:h}=size
  if(!fits(size,1))throw Error('Choose a smaller output (up to 8192 px and 32 MP).')
  const output=surface(w,h)
  const ctx=output.getContext('2d',{willReadFrequently:true})!
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(img,0,0,w,h)
  // Process overlapping strips to keep memory bounded even at x16.
  const strip=surface(w,264),blur=strip.getContext('2d',{willReadFrequently:true})!
  blur.filter='blur(1.1px)'
  const sharp=s.sharp/100*(s.model==='Topaz Generative'?2.4:1.55)
  for(let y=0;y<h;y+=256){
    signal.throwIfAborted()
    const rows=Math.min(256,h-y)
    blur.clearRect(0,0,w,264)
    blur.imageSmoothingQuality='high'
    blur.drawImage(img,0,4-y,w,h)
    const pixels=ctx.getImageData(0,y,w,rows),d=pixels.data,b=blur.getImageData(0,4,w,rows).data
    for(let i=0;i<d.length;i+=4){
      if(!d[i+3])continue
      const skin=s.face&&d[i]>d[i+1]&&d[i+1]>d[i+2]&&d[i]-d[i+2]>15
      const edge=Math.abs(d[i+1]-b[i+1])
      const texture=skin?s.creativity/12*((Math.imul(i+y,1234567)>>>0)/4294967296-.5):0
      const boost=sharp+(skin?s.strength/100:0)-s.denoise/100*1.35/(1+edge/8)
      for(let j=i;j<i+3;j++)d[j]+=(d[j]-b[j])*boost+texture
    }
    ctx.putImageData(pixels,0,y)
    progress(Math.round((y+rows)*95/h))
    await new Promise(resolve=>setTimeout(resolve,0))
  }
  return asBlob(output)
}

export async function encodeVideo(src:string,size:Size,s:Settings,{signal,progress}:Job){
  if(typeof MediaRecorder==='undefined'||!MediaRecorder.isTypeSupported('video/webm'))throw Error('WebM export requires a compatible browser such as Chrome.')
  const video=document.createElement('video')
  video.playsInline=true
  const canvas=surface(size.width,size.height),ctx=canvas.getContext('2d')!
  const stream=canvas.captureStream(s.fps)
  const audio=new AudioContext()
  let frame=0
  try{
    await audio.resume()
    signal.throwIfAborted()
    const dest=audio.createMediaStreamDestination()
    audio.createMediaElementSource(video).connect(dest)
    stream.addTrack(dest.stream.getAudioTracks()[0])
    ctx.imageSmoothingQuality='high'
    ctx.filter=videoLooks[s.model][s.preset]
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:size.width*size.height*3+3000000})
    const parts:Blob[]=[]
    return await new Promise<Blob>((resolve,reject)=>{
      const stop=()=>{if(recorder.state!=='inactive')recorder.stop()}
      const abort=()=>{reject(new Error('Cancelled'));stop()}
      signal.addEventListener('abort',abort,{once:true})
      recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
      recorder.onerror=()=>reject(new Error('Video encoding failed. Try a smaller output.'))
      recorder.onstop=()=>{
        signal.removeEventListener('abort',abort)
        if(!parts.length)reject(new Error('No frames recorded.'))
        else resolve(new Blob(parts,{type:'video/webm'}))
      }
      function draw(){
        ctx.drawImage(video,0,0,size.width,size.height)
        progress(Math.floor(video.currentTime/video.duration*100)||0)
        frame=requestAnimationFrame(draw)
      }
      video.onerror=()=>reject(new Error('This video cannot be decoded.'))
      video.onended=stop
      video.onplaying=()=>{
        if(recorder.state!=='inactive')return
        try{recorder.start(500);draw()}catch(e){reject(e)}
      }
      video.src=src
      void video.play().catch(reject)
      if(signal.aborted)abort()
    })
  }finally{
    cancelAnimationFrame(frame);video.pause();video.removeAttribute('src');video.load()
    stream.getTracks().forEach(t=>t.stop())
    void audio.close()
  }
}
