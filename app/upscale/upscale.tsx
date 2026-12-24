'use client'
import { useCopy } from '../i18n'

import {useEffect,useRef,useState} from 'react'
import {samples} from '../../lib/shot-catalog'
import {authClient} from '../../lib/auth-client'
import {useAppearance} from '../appearance-settings'
import {collectAssets,libraryPreferences} from '../assets/library-data'
import {storeMedia} from '../assets/media-store'
import {AssetPicker} from '../image/edit/asset-picker'
import {Icon} from '../image/edit/icons'
import {Panel} from './panel'
import {defaults,dimensions,enlarge,encodeVideo,fits,type Size,type Settings} from './render'

type Source={id:string,name:string,src:string,video:boolean}
type Result={src:string,name:string}
const example:Source={id:'sample',name:'Portrait',src:'/studies/portrait.webp',video:false}
const videoExamples:Source[]=['coupe','concrete','wave'].map(id=>({id:'study-'+id,name:id+'.mp4',src:'/media/'+id+'.mp4',video:true}))

function Compare({before,after,sample=false}:{before:string,after:string,sample?:boolean}){
  const ui=useCopy()
  const [split,move]=useState(50)
  return <div className="up-compare" style={{'--split':split+'%'} as React.CSSProperties}>
    <img alt={ui("Upscaled")} src={after}/>
    <img alt={ui("Original")} className={sample?'up-soft':''} src={before}/>
    <div><span><Icon name="back"/><Icon name="next"/></span></div>
    <input type="range" min="0" max="100" aria-label={ui("Compare original and upscaled")} value={split} onChange={e=>move(+e.target.value)}/>
  </div>
}

export function Upscale(){
  const ui=useCopy()
  useAppearance()
  const session=authClient.useSession()
  const owner=session.data?.user.id??null
  if(session.isPending)return <main className="up-loading" aria-busy="true"/>
  if(session.error&&session.error.status!==503)return <main role="alert">{ui("Could not load your session.")}</main>
  return <Studio owner={owner} key={owner??'guest'}/>
}

function Studio({owner}:{owner:string|null}){
  const ui=useCopy()
  const [items,setItems]=useState<Source[]>([])
  const [id,select]=useState('')
  const [picker,show]=useState(false)
  const [error,warn]=useState('')
  const [loading,wait]=useState(()=>typeof window!=='undefined'&&new URLSearchParams(location.search).has('media'))
  const [busy,lock]=useState(false)
  const [dragging,drag]=useState(false)
  const urls=useRef(new Set<string>())
  const settings=useRef(new Map<string,Settings>())
  const outputs=useRef(new Map<string,Result>())
  const key='esquisse.upscale.'+(owner??'guest')
  const current=items.find(a=>a.id===id)
  function url(blob:Blob){
    const src=URL.createObjectURL(blob)
    urls.current.add(src)
    return src
  }
  useEffect(()=>{
    let live=true
    const tracked=urls.current
    function sync(){
      const media=new URLSearchParams(location.search).get('media')
      select(media??'')
    }
    async function init(){
      try{
        const requested=new URLSearchParams(location.search).get('media')
        const ids=localStorage.getItem(key)?.split(',')??[]
        const wanted=new Set([requested,...ids].filter(Boolean))
        if(!wanted.size)return
        // Restore recent items in the background. Only release URLs created by this read.
        const restored:string[]=[]
        const list=wanted.size===1&&wanted.has(example.id)?[]:await collectAssets(owner,b=>{
          if(!live)return ''
          const src=url(b)
          restored.push(src)
          return src
        })
        if(!live)return
        const {states}=libraryPreferences(owner)
        const rows=list.filter(a=>wanted.has(a.id)&&a.type!=='audio'&&!states[a.id]?.trash).map(a=>({id:a.id,name:a.name,src:a.src,video:a.type==='video'}))
        const available=[...rows,example,...videoExamples,...samples.map(s=>({
          id:'shot-'+s.id,name:s.name,video:!!s.video,src:(s.video||s.image)!
        }))]
        const recent=[...wanted].map(i=>available.find(a=>a.id===i)).filter((a):a is Source=>!!a)
        const retained=new Set(recent.map(a=>a.src))
        for(const src of restored)if(!retained.has(src)){URL.revokeObjectURL(src);tracked.delete(src)}
        if(requested&&!recent.some(a=>a.id===requested))warn('This item is unavailable. Choose a new source.')
        setItems(current=>[...current,...recent.filter(row=>!current.some(a=>a.id===row.id))])
        if(requested)sync()
      }catch{if(live)warn('Could not restore the library. You can still drop a file here.')}
      finally{if(live)wait(false)}
    }
    void init()
    window.addEventListener('popstate',sync)
    return ()=>{live=false;window.removeEventListener('popstate',sync);tracked.forEach(s=>URL.revokeObjectURL(s));tracked.clear()}
  },[owner,key])
  function open(rows:Source[]){
    const first=rows[0]
    warn('')
    if(first){
      const next=[...rows,...items.filter(a=>!rows.some(r=>r.id===a.id))]
      setItems(next)
      try{localStorage.setItem(key,next.slice(0,20).map(a=>a.id).join(','))}catch{/* Session only. */}
    }
    const nextId=first?.id??''
    if(id!==nextId)history.pushState(null,'','/upscale'+(first?'?media='+encodeURIComponent(nextId):''))
    select(nextId)
  }
  async function drop(files:File[]){
    if(busy||loading||!files.length)return
    lock(true)
    try{
      const data=files.map(file=>{
        const video=file.type.startsWith('video/')
        if(!video&&!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choose a PNG, JPEG, WebP or video file.')
        return {id:crypto.randomUUID(),date:new Date().toISOString(),name:file.name,type:video?'video' as const:'image' as const,blob:file}
      })
      await storeMedia(owner,data)
      open(data.map(a=>({id:a.id,name:a.name,video:a.type==='video',src:url(a.blob)})))
    }catch(e){warn(e instanceof Error?e.message:'Could not import files.')}finally{lock(false)}
  }
  async function pick(blob:Blob,name:string,assetId:string,isProject:boolean){
    const video=blob.type.startsWith('video/')
    const sourceId=isProject?crypto.randomUUID():assetId
    if(isProject)await storeMedia(owner,[{id:sourceId,date:new Date().toISOString(),blob,name,type:video?'video':'image'}])
    open([{id:sourceId,name,src:url(blob),video}])
  }
  return <main className="up-main" data-drag={dragging}
    onDragOver={e=>{e.preventDefault();if(!picker&&!busy)drag(true)}}
    onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))drag(false)}}
    onDrop={e=>{e.preventDefault();drag(false);if(!picker)void drop(Array.from(e.dataTransfer.files))}}>
    {error&&<div role="alert">{error}<button aria-label={ui("Dismiss")} onClick={()=>warn('')}><Icon name="close"/></button></div>}
    {loading?<div className="up-loading" aria-busy="true"/>:!current?
      <section className="up-start">
        <Compare before={example.src} after={example.src} sample/>
        <h1>{ui("UPSCALE")}</h1>
        <p>{ui("Upload an image or video to enhance")}<br/> {ui("its resolution and detail.")}</p>
        <button disabled={busy} onClick={()=>show(true)}><Icon name="cloud"/>{ui("Upload Media")}</button>
        <button disabled={busy} onClick={()=>open([example])}>{ui("Try a sample")}</button>
      </section>:
      <Workspace key={id} owner={owner} source={current} busy={busy} lock={lock} error={warn} url={url}
        initial={settings.current.get(id)} remember={s=>settings.current.set(id,s)}
        saved={outputs.current.get(id)} result={r=>{if(r)outputs.current.set(id,r);else outputs.current.delete(id)}}>
        <div className="up-rail" inert={busy}>
          <button title={ui("Upload Media")} aria-label={ui("Add media")} onClick={()=>show(true)}><Icon name="plus"/></button>
          {items.map(item=><button key={item.id} title={item.name} aria-label={'Open '+item.name} aria-pressed={id===item.id}
            onClick={()=>{warn('');select(item.id);if(id!==item.id)history.pushState(null,'','/upscale?media='+encodeURIComponent(item.id))}}>
            {item.video?<video src={item.src} muted preload="metadata"/>:<img src={item.src} alt=""/>}
          </button>)}
        </div>
        <button className="up-back" disabled={busy} aria-label={ui("Back to upload")} onClick={()=>open([])}><Icon name="back"/></button>
      </Workspace>}
    {picker&&<AssetPicker owner={owner} video selected={[]} pick={pick} close={()=>show(false)}/>}
  </main>
}

type WorkspaceProps={source:Source,owner:string|null,busy:boolean,lock:(v:boolean)=>void,error:(message:string)=>void,
  initial?:Settings,remember:(s:Settings)=>void,saved?:Result,result:(r?:Result)=>void,url:(blob:Blob)=>string,children:React.ReactNode}
function Workspace({source,owner,busy,lock,error,initial,remember,saved,result,url,children}:WorkspaceProps){
  const ui=useCopy()
  const {video,src,name}=source
  const [size,measure]=useState<Size>()
  const [config,configure]=useState<Settings|undefined>(initial)
  const [done,finish]=useState(saved)
  const [percent,progress]=useState(0)
  const controller=useRef<AbortController|null>(null)
  const image=useRef<HTMLImageElement>(null)
  const player=useRef<HTMLVideoElement>(null)
  useEffect(()=>()=>{controller.current?.abort();lock(false)},[lock])
  function ready(width:number,height:number){
    const size={width,height}
    measure(size)
    configure(prev=>prev??defaults(size,video))
  }
  function change(s:Settings){
    if(done)URL.revokeObjectURL(done.src)
    configure(s);remember(s);finish(undefined);result();error('')
  }
  const output=config&&size?dimensions(size,video,config):undefined
  const valid=!!output&&(video||fits(output,1))
  async function run(){
    if(!size||!config||!output||!valid||busy||controller.current)return
    const job=new AbortController()
    controller.current=job
    lock(true);progress(0);error('');player.current?.pause()
    try{
      const task={signal:job.signal,progress}
      const blob=video?await encodeVideo(src,output,config,task):await enlarge(image.current!,output,config,task)
      job.signal.throwIfAborted()
      const filename=name.replace(/\.[^.]+$/,'').slice(0,70)+'-upscaled-'+output.width+'x'+output.height+(video?'.webm':'.png')
      const next={src:url(blob),name:filename}
      finish(next);result(next)
      try{await storeMedia(owner,[{id:crypto.randomUUID(),date:new Date().toISOString(),type:video?'video':'image',enhanced:true,name:filename,blob}])}
      catch{error('Could not save to My renders. Download the result now.')}
    }catch(e){if(!job.signal.aborted)error(e instanceof Error?e.message:'Upscale failed.')}
    finally{if(controller.current===job){controller.current=null;lock(false)}}
  }
  const failed=()=>error('Unsupported or damaged media. Choose another file using +.')
  return <div className="up-work">
    <section className="up-stage">
      {children}
      <div className="up-view">
        <div className="up-frame" style={{'--ratio':size?size.width/size.height:1} as React.CSSProperties}>
          {video?<><video hidden={!!done} ref={player} src={src} playsInline controls onError={failed}
            onLoadedMetadata={e=>ready(e.currentTarget.videoWidth,e.currentTarget.videoHeight)}/>
            {done&&<video controls playsInline src={done.src} aria-label={ui("Upscaled video")} onError={failed}/>}</>:
            <img hidden={!!done} ref={image} alt={name} src={src} onError={failed} onLoad={e=>ready(e.currentTarget.naturalWidth,e.currentTarget.naturalHeight)}/>}
          {done&&!video&&<Compare before={src} after={done.src}/>}
          {!done&&!busy&&!video&&size&&<button className="up-overlay" disabled={!valid} aria-label={ui("Upscale preview")} onClick={run}><Icon name="enhance"/>{ui("Upscale")}</button>}
          {busy&&<div className="up-progress" role="status">{ui("Processing ·")} {percent}%</div>}
        </div>
      </div>
    </section>
    {size&&config&&<Panel video={video} size={size} s={config} set={change} busy={busy}>
      {busy?<button className="up-submit" onClick={()=>controller.current?.abort()}>{ui("Cancel ·")} {percent}%</button>:
        done?<><a className="up-submit" download={done.name} href={done.src}><Icon name="download"/>{ui("Download")}</a>
          <div className="up-links"><button onClick={()=>change(config)}>{ui("Edit settings")}</button><a href="/assets?section=enhanced">{ui("My renders")}</a></div></>:
        <button disabled={!valid} className="up-submit" onClick={run}>{valid?<>{ui("Upscale")} <span><Icon name="enhance"/>{ui("Free")}</span></>:ui("Choose a smaller resolution")}</button>}
    </Panel>}
  </div>
}
