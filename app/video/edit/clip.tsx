import { Label } from '../../i18n'
import {useEffect,useRef,useState,type RefObject} from 'react'
import {FilePreview,VideoIcon} from '../video-media'
import {sampleLabel,sampleTags,ShotDetails} from '../shot-details'
import {ClipActions,type CardActions} from './gallery'
import type {StoredMedia} from '../../assets/media-store'
import type {Settings} from '../../../lib/video-edit'

export type Clip={id:string,name:string,url:string,date?:string,blob?:Blob,engine:string,description:string,poster?:string,source?:string,recipe?:StoredMedia['videoEdit']}
export type Meta={duration:number,width:number,height:number}

function ratio(w:number,h:number){
  const gcd=(a:number,b:number):number=>b?gcd(b,a%b):a
  const factor=gcd(w,h)
  return w/factor+':'+h/factor
}
function appearance(s?:Settings){
  if(!s||s.engine!=='local'||!['edit','effects','palette','relight'].includes(s.tool))return
  const filter:Record<string,string>={Cinema:'contrast(1.13) saturate(.85)',Noir:'grayscale(1) contrast(1.18)',
    Amber:'sepia(.44)',Cool:'sepia(.3) hue-rotate(170deg)',Vivid:'saturate(1.45) contrast(1.09)','Soft focus':'blur(2px)'}
  return {filter:(filter[s.look]??'')+' brightness('+(1+s.brightness/100)+') contrast('+s.contrast/100+') saturate('+s.saturation/100+')',
    transform:s.look==='Mirror'?'scaleX(-1)':undefined}
}
export function ClipCard({clip,source,active,s,player,onMeta,use,edit,disabled,actions,standalone,useFrame}:{
  standalone?:'upscale'|'effects',useFrame?:(video:HTMLVideoElement)=>void
  clip:Clip,source?:Clip,active:boolean,s?:Settings,player:RefObject<HTMLVideoElement|null>,onMeta:(meta:Meta)=>void,
  actions:CardActions,use:()=>void,edit:()=>void,disabled:boolean
}){
  const own=useRef<HTMLVideoElement>(null)
  const ref=active?player:own
  const [meta,setMeta]=useState<Meta>()
  const [playing,play]=useState(false)
  const [started,start]=useState(false)
  const [failed,fail]=useState(false)
  const [before,compare]=useState(false)
  const [details,setDetails]=useState(true)
  const [original,showOriginal]=useState(false)
  const item=before&&source?source:clip
  const trim=s?.tool==='edit'&&s.engine==='local'
  const crop=s?.tool==='reframe'&&s.engine==='local'&&!original
  const preview=!!s&&s.engine==='local'&&['effects','edit','reframe','palette','relight'].includes(s.tool)
  const [a,b]=s?.ratio.split(':').map(Number)??[1,1]
  const cropWidth=meta?Math.min(1,meta.height*a/b/meta.width)*100:100
  const cropHeight=meta?Math.min(1,meta.width*b/a/meta.height)*100:100
  useEffect(()=>{
    if(!active)own.current?.pause()
    compare(false);showOriginal(false)
  },[active,s?.tool])
  const sample=item.engine===sampleLabel
  const prompt=item.recipe?.settings?.prompt||item.description
  const selectSource=useFrame?<button disabled={disabled} onClick={()=>{if(ref.current)useFrame(ref.current)}}><VideoIcon name="photo"/><Label text="Use frame"/></button>:(!active||s)&&<button disabled={disabled} onClick={active?edit:use}><VideoIcon name="prompt"/>{active?(standalone?'Replace video':'Change tool'):'Use source'}</button>
  const rerun=<button disabled={disabled} onClick={()=>actions.run('regenerate')}><VideoIcon name="rerun"/><Label text="Rerun"/></button>
  return <article className={standalone?'vc-review':'ve-review'} data-details={details} data-checked={actions.checked} data-playing={playing}
    style={{[standalone?'--shot-ratio':'--clip-ratio']:meta?.height?meta.width/meta.height:16/9} as React.CSSProperties} aria-label={clip.name}>
    <div className={standalone?'vc-stage ve-player':'ve-player'}>
      <video key={item.id} ref={ref} controls={!!standalone||started} playsInline preload="metadata" src={item.url} poster={item.poster}
        style={appearance(original?undefined:s)} aria-label={'Play '+item.name}
        onLoadedMetadata={e=>{
          const el=e.currentTarget
          const info={duration:Math.round(el.duration*100)/100,width:el.videoWidth,height:el.videoHeight}
          setMeta(info);fail(false)
          if(!before)onMeta(info)
        }}
        onPlay={e=>{
          const v=e.currentTarget
          document.querySelectorAll<HTMLVideoElement>('.ve-player video').forEach(el=>{if(el!==v)el.pause()})
          if(trim&&(v.currentTime<s.start||s.end&&v.currentTime>=s.end))v.currentTime=s.start
          play(true);start(true)
        }}
        onPause={()=>play(false)} onEnded={()=>play(false)} onError={()=>{fail(true);if(!before)actions.failed()}}
        onTimeUpdate={e=>{
          const v=e.currentTarget
          if(trim&&s.end&&v.currentTime>=s.end&&!v.paused){v.pause();v.currentTime=s.start}
        }}/>
      {crop&&meta&&<div className="ve-crop" style={{aspectRatio:meta.width+'/'+meta.height,width:'min(100%, '+100*meta.width/meta.height+'cqh)'}}>
        <div style={{width:cropWidth+'%',height:cropHeight+'%',left:(100-cropWidth)*s.x/100+'%',top:(100-cropHeight)*s.y/100+'%'}}/>
      </div>}
      {failed?<p><Label text="Preview unavailable in this browser. Download the file to play it."/></p>:
        !standalone&&!playing&&<button className="ve-play" aria-label={'Play clip '+item.name} onClick={()=>void ref.current?.play().catch(()=>fail(true))}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M5 4.7Q5 2 7.5 3.5L20 10.7q2 1.3 0 2.6L7.5 20.5Q5 22 5 19.3Z"/></svg>
        </button>}
      <ClipActions actions={actions} clip={clip} disabled={disabled} standalone={standalone} frameMode={!!useFrame} details={details} toggleDetails={()=>setDetails(!details)}/>
      <div className="ve-float">
        {preview&&<button aria-pressed={original} onClick={()=>showOriginal(!original)}>{original?'Preview':'Original'}</button>}
        {source&&!s&&<button aria-pressed={before} onClick={()=>{compare(!before);play(false);start(false);fail(false)}}>{before?'After':'Before'}</button>}
      </div>
    </div>
    {standalone?details&&<ShotDetails title={item.name.replace(/\.[^.]+$/,'')} model={sample||item.engine==='Upload'?undefined:item.engine}
      prompt={prompt===item.name?'':prompt} date={item.date}
      tags={sample?sampleTags:meta?[Math.min(meta.width,meta.height)+'p',Number.isFinite(meta.duration)?meta.duration.toFixed(1)+'s':'—',ratio(meta.width,meta.height)]:[]}
      actions={<div className="vu-actions">{selectSource}{clip.recipe?.tool===standalone&&rerun}</div>}/>
    :<aside className="ve-info">
      {sample?<strong>{item.name.replace(/\.mp4$/,'')}</strong>:<span className="ve-engine"><VideoIcon name="film"/>{item.engine}</span>}
      <p>{prompt}</p>
      <div className="ve-strip">
        {source&&<video muted playsInline src={source.url} poster={source.poster} preload="metadata" title="Source"/>}
        {!source&&<video muted playsInline src={clip.url} poster={clip.poster} preload="metadata" title={clip.name}/>}
        {clip.recipe?.references?.map((file,i)=><span key={i} title={file.name}><FilePreview file={file}/></span>)}
      </div>
      {meta&&<div className="ve-tags"><span><VideoIcon name="frames"/>{Math.min(meta.width,meta.height)}p</span>
        <span><VideoIcon name="clock"/>{Number.isFinite(meta.duration)?meta.duration.toFixed(1)+'s':'—'}</span><span>{ratio(meta.width,meta.height)}</span></div>}
      <div className="ve-bottom">
        {selectSource}
        <div className="ve-bottom-actions" inert={disabled}>
          {rerun}
          <button aria-label="Copy prompt" title="Copy prompt" onClick={()=>actions.run('copy')}><VideoIcon name="copy"/></button>
          <button aria-label="Delete" title="Delete" onClick={()=>actions.run('delete')}><VideoIcon name="trash"/></button>
        </div>
        <small>{item.date?new Date(item.date).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}):'Esquisse · Sample shot'}</small>
      </div>
    </aside>}
  </article>
}
