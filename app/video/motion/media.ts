import {panel} from '../../../lib/video-edit'

export type Source={id:string;file:File;seconds:number;libraryId?:string}
export type Mode='transfer'|'swap'
export const modeLabels={transfer:'Motion transfer',swap:'Objects swap'}

export async function inspectVideo(file:File,id:string,libraryId?:string):Promise<Source>{
  if(!['video/mp4','video/quicktime'].includes(file.type))throw Error('Choose an MP4 or MOV video.')
  if(file.size>32*1024*1024)throw Error('Choose a video up to 32 MB.')
  const v=document.createElement('video')
  const url=URL.createObjectURL(file)
  try{
    await new Promise<void>((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Could not read the video.')),12000)
      v.onloadedmetadata=()=>{clearTimeout(timer);resolve()}
      v.onerror=()=>{clearTimeout(timer);reject(Error('Could not play this clip. Try H.264 MP4.'))}
      v.preload='metadata';v.src=url
    })
    if(!Number.isFinite(v.duration)||v.duration<4||v.duration>30)throw Error('Choose a video from 4 to 30 seconds.')
    const ratio=v.videoWidth/v.videoHeight
    if(Math.min(v.videoWidth,v.videoHeight)<300||Math.max(v.videoWidth,v.videoHeight)>6000||ratio<.4||ratio>2.5)
      throw Error('Use 300–6,000 pixels per side and a ratio between 2:5 and 5:2.')
    return {file,id,libraryId,seconds:v.duration}
  }finally{URL.revokeObjectURL(url)}
}

export async function checkImages(files:File[]){
  if(files.length>30)throw Error('Use up to 30 images.')
  if(files.reduce((sum,f)=>sum+f.size,0)>40000000)throw Error('Keep all images under 40 MB in total.')
  for(const file of files){
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5000000)
      throw Error('Use JPG, PNG or WebP up to 5 MB each.')
    try{(await createImageBitmap(file)).close()}catch{throw Error('Could not read '+file.name)}
  }
}

export function motionSettings(mode:Mode,seconds:number,quality:string,sound:boolean,count:number,target:string,text:string,flash=false){
  const tags=Array.from({length:count},(_,i)=>'@Image'+(i+1)).join(', ')
  const prompt=(mode==='transfer'
    ?'Recreate the movement, gestures, timing, framing and camera path of @Video1 in a new shot. Build the subjects and scene from '+tags+'. Preserve their appearance throughout.'
    :'In @Video1 replace only '+target.trim()+' using '+tags+'. Preserve everything else including the original lighting, background, timing, camera and motion.')
    +' '+text.trim()
  if(prompt.length>2000)throw Error('Shorten the prompt to fit 2,000 characters including the motion instructions.')
  if(prompt.match(/@(Image|Audio|Video)\d+/g)?.some(t=>t!=='@Video1'&&!tags.split(', ').includes(t)))throw Error('Check the numbered references in the prompt.')
  return {...panel('edit',flash?'flash':'seedance'),motion:mode,extra:Math.round(seconds),quality,sound,prompt:prompt.trim()}
}
