'use client'
import { useCopy } from '../../i18n'

import {GenerationsButton,VideoTabs,useVideoState} from '../video-session'
import { useStudioProvider } from '../../studio-provider'
import {useRouter} from 'next/navigation'
import {useEffect,useRef,useState} from 'react'
import {authClient} from '../../../lib/auth-client'
import {useAppearance} from '../../appearance-settings'
import {storedMedia,storeMedia,type StoredMedia} from '../../assets/media-store'
import {libraryPreferences} from '../../assets/library-data'
import {AssetPicker} from '../../image/edit/asset-picker'
import {VideoIcon,FilePreview} from '../video-media'
import {Menu,Switch} from '../edit/panel'
import {ClipCard,type Clip} from '../edit/clip'
import {useGallery} from '../edit/gallery'
import {MotionLibrary,type Motion} from './library'
import {modeLabels,inspectVideo,checkImages,motionSettings,type Source,type Mode} from './media'

export function MotionControl(){
  const ui=useCopy()
  useAppearance()
  const session=authClient.useSession()
  if(session.isPending)return <main aria-busy="true"/>
  if(session.error&&session.error.status!==503)return <main role="alert">{ui("Could not load your session.")}</main>
  const owner=session.data?.user.id??null
  return <Workspace key={owner} owner={owner}/>
}

function Workspace({owner}:{owner:string|null}){
  const ui=useCopy()
  const provider=useStudioProvider('video',1,{operation:'motion control'})
  const router=useRouter()
  const [mode,setMode]=useVideoState<Mode>('motion.mode','transfer')
  const [history,showHistory]=useVideoState('motion.history',false)
  const [clips,setClips]=useState<Clip[]>([])
  const [source,setSource]=useVideoState<Source|undefined>('motion.source',undefined)
  const [images,setImages]=useVideoState<File[]>('motion.images',[])
  const [picker,pick]=useState<'image'|'video'>()
  const [target,setTarget]=useVideoState('motion.target','')
  const [prompt,setPrompt]=useVideoState('motion.prompt','')
  const [enabled,enable]=useVideoState('motion.enabled',false)
  const [quality,setQuality]=useVideoState('motion.quality','720p')
  const [flash,setFlash]=useVideoState('motion.flash',false)
  const engine=flash?'Seedance 2.5 Flash':'Seedance 2.5'
  const maxImages=flash?10:30
  const [sound,setSound]=useVideoState('motion.sound',true)
  const [error,warn]=useState('')
  const [busy,lock]=useState('')
  const [review,setReview]=useState<ReturnType<typeof motionSettings>>()
  const [limit,setLimit]=useVideoState('motion.limit',6)
  const player=useRef<HTMLVideoElement>(null)
  const confirm=useRef<HTMLDialogElement>(null)
  const bulk=useRef<HTMLInputElement>(null)
  const rows=useRef(new Map<string,StoredMedia>())
  const urls=useRef(new Set<string>())
  const gallery=useGallery(owner,clips,!!busy,(c,action)=>{
    if(action==='reuse')void selectClip(c)
    else if(action==='regenerate'&&rows.current.get(c.id)?.motion)void restore(c.id)
    else if(action==='regenerate')router.push('/video/edit?rerun='+encodeURIComponent(c.id))
    else router.push('/video/edit?clip='+encodeURIComponent(c.id)+'&tool='+action)
  },ids=>{if(source&&ids.includes(source.id))setSource(undefined)})
  function asClip(row:StoredMedia):Clip{
    const url=URL.createObjectURL(row.blob)
    urls.current.add(url)
    return {id:row.id,name:row.name,blob:row.blob,url,date:row.date,source:row.videoEdit?.source,recipe:row.videoEdit,
      engine:row.videoEdit?.engine??'Upload',description:row.videoEdit?.description??row.name}
  }
  useEffect(()=>{
    let live=true
    const list=urls.current
    void storedMedia(owner).then(media=>{
      if(!live)return
      const videos=media.filter(m=>m.type==='video').sort((a,b)=>b.date.localeCompare(a.date))
      for(const row of videos)rows.current.set(row.id,row)
      setClips(videos.filter(r=>r.videoEdit&&r.videoEdit.tool!=='sample').map(asClip))
      const id=new URLSearchParams(location.search).get('rerun')
      if(id)void restore(id)
    }).catch(()=>{if(live)warn('Could not read local generations.')})
    return ()=>{live=false;list.forEach(url=>URL.revokeObjectURL(url));list.clear()}
  },[owner])
  useEffect(()=>{if(review)confirm.current?.showModal()},[review])
  function focusSource(){
    document.querySelector('.mc-inputs')?.scrollTo(0,0)
    if(matchMedia('(max-width:760px)').matches)window.scrollTo(0,0)
  }
  async function run(label:string,work:()=>Promise<void>){
    if(busy)return false
    lock(label);warn('')
    try{await work();return true}
    catch(e){warn(e instanceof Error?e.message:'Could not finish the action.');return false}
    finally{lock('')}
  }
  async function restore(id:string){
    await run('Restoring…',async()=>{
      const row=rows.current.get(id),recipe=row?.videoEdit
      const input=recipe?.source&&rows.current.get(recipe.source)
      const states=libraryPreferences(owner).states
      if(!input||!row?.motion||!recipe?.settings||states[id]?.trash||states[input.id]?.trash)throw Error('The saved motion or its source is unavailable.')
      setSource(await inspectVideo(new File([input.blob],input.name,{type:input.blob.type}),input.id))
      setMode(row.motion.mode);setPrompt(row.motion.prompt);enable(!!row.motion.prompt);setTarget(row.motion.target)
      setFlash(recipe.settings.engine==='flash');setQuality(recipe.settings.quality);setSound(recipe.settings.sound);setImages(recipe.references??[])
      focusSource()
    })
  }
  function selectClip(c:Clip){
    return run('Loading clip…',async()=>{
      setSource(await inspectVideo(new File([c.blob!],c.name,{type:c.blob!.type}),c.id))
      focusSource()
    })
  }
  function libraryClip(item:Motion){
    return run('Loading motion…',async()=>{
      const response=await fetch(item.src)
      if(!response.ok)throw Error('Could not load this motion.')
      const file=new File([await response.blob()],item.name+'.mp4',{type:'video/mp4'})
      setSource(await inspectVideo(file,crypto.randomUUID(),item.id))
      focusSource()
    })
  }
  async function addImages(files:File[]){
    const next=[...images,...files]
    if(next.length>maxImages)throw Error('Use up to '+maxImages+' images for '+engine+'.')
    await checkImages(next)
    setImages(next);warn('')
  }
  function drop(files:File[]){
    void run('Checking files…',async()=>{
      const videos=files.filter(f=>f.type.startsWith('video/'))
      if(videos.length>1)throw Error('Use one reference video at a time.')
      const video=videos[0]&&await inspectVideo(videos[0],crypto.randomUUID())
      const pictures=files.filter(f=>f!==videos[0])
      if(pictures.length)await addImages(pictures)
      if(video)setSource(video)
    })
  }
  function prepare(){
    if(provider.preview)return
    warn('')
    if(!source)return pick('video')
    if(!images.length)return pick('image')
    if(mode==='swap'&&!target.trim())return warn('Describe what to replace in the video.')
    try{setReview(motionSettings(mode,source.seconds,quality,sound,images.length,target,enabled?prompt:'',flash))}
    catch(e){warn((e as Error).message)}
  }
  async function submit(){
    if(provider.preview)return
    if(!source||!review||busy)return
    confirm.current?.close()
    await run('Generating with Seedance…',async()=>{
      const data=new FormData()
      data.set('settings',JSON.stringify(review));data.set('video',source.file);data.set('confirm','fal')
      images.forEach(f=>data.append('reference',f))
      if(!rows.current.has(source.id)){
        const row:StoredMedia={id:source.id,blob:source.file,name:source.file.name,type:'video',date:new Date().toISOString()}
        await storeMedia(owner,[row]);rows.current.set(row.id,row)
      }
      const result=await fetch('/api/video/edit',{method:'POST',headers:{'X-Esquisse-Client':'studio'},body:data}).catch(()=>{throw Error('Connection interrupted. Check fal history before retrying.')})
      if(!result.ok)throw Error((await result.json().catch(()=>null))?.error??'Check fal history before retrying.')
      const blob=await result.blob()
      if(!blob.size||!blob.type.startsWith('video/'))throw Error('No video received. Check fal history before retrying.')
      const row:StoredMedia={id:crypto.randomUUID(),type:'video',name:source.file.name.replace(/\.[^.]+$/,'')+'-'+mode+'.mp4',
        date:new Date().toISOString(),blob,enhanced:true,motion:{mode,prompt:enabled?prompt:'',target},
        videoEdit:{tool:'motion',engine:'Motion Control · '+engine,description:modeLabels[mode],source:source.id,settings:review,references:images}}
      try{await storeMedia(owner,[row])}catch{warn('Browser storage full. Download the result before leaving.')}
      rows.current.set(row.id,row)
      const output=asClip(row)
      setClips(prev=>[output,...prev]);gallery.clear();showHistory(true)
      requestAnimationFrame(()=>{
        document.querySelector('.mc .ve-feed')?.scrollTo(0,0)
        if(matchMedia('(max-width:760px)').matches)document.querySelector('.mc .ve-work')?.scrollIntoView()
      })
    })
  }
  return <main className="ve mc" aria-label={ui("Motion Control")} onDragOver={e=>e.preventDefault()} onDrop={e=>{
    e.preventDefault();if(!busy&&!picker&&e.dataTransfer.files.length)drop(Array.from(e.dataTransfer.files))
  }}>
    <aside className="ve-left">
      <VideoTabs active="motion" busy={!!busy}/>
      <button className="mc-jump" onClick={()=>{
        showHistory(false)
        requestAnimationFrame(()=>document.querySelector('.mc .ve-work')?.scrollIntoView())
      }}><VideoIcon name="web"/>{ui("Browse Motion Library")}</button>
      <div className="ve-settings mc-inputs" inert={!!busy}>
        <div className="mc-banner">
          <Menu label="Motion Control" model cover={<span className="mc-art">{ui("Motion Control")}</span>} value={engine} options={['Seedance 2.5','Seedance 2.5 Flash']}
            details={{'Seedance 2.5':'Up to 30 images · 1080p','Seedance 2.5 Flash':'Up to 10 images · 720p'}}
            choose={v=>{
              const fast=v.endsWith('Flash')
              if(fast&&images.length>10)return warn('Remove extra images to switch to Flash. It accepts up to 10.')
              if(fast&&quality==='1080p')setQuality('720p')
              setFlash(fast);warn('')
            }}/>
        </div>
        <div className="ve-segments">{(['transfer','swap'] as const).map(m=>
          <button key={m} aria-pressed={mode===m} onClick={()=>{setMode(m);warn('')}}>{modeLabels[m]}</button>)}</div>
        {source?<div className="mc-source">
          <FilePreview file={source.file} large/>
          <div><button title={source.file.name} aria-label={ui("Replace video")} onClick={()=>pick('video')}>{source.file.name}</button>
            <small>{source.seconds.toFixed(1)}s</small><button aria-label={ui("Remove video")} onClick={()=>{setSource(undefined);warn('')}}><VideoIcon name="close"/></button></div>
        </div>:<button className="mc-drop" onClick={()=>pick('video')}>
          <span><i><VideoIcon name="camera"/></i></span><strong>{ui("Reference video")}</strong>
          <small>{ui("Add a 4–30 second video or choose one from the motion library.")}</small>
        </button>}
        {mode==='swap'&&<label className="mc-field">{ui("What should change?")}
          <input value={target} maxLength={220} placeholder={ui("e.g. the jacket on the left")} onChange={e=>{setTarget(e.target.value);warn('')}}/>
        </label>}
        {images.length===0?<button className="mc-drop" onClick={()=>pick('image')}>
          <span><i><VideoIcon name="people"/></i><i><VideoIcon name="photo"/></i><i><VideoIcon name="box"/></i></span>
          <strong>{mode==='swap'?ui("Replacement images"):ui("Characters & objects")}</strong>
          <small>{mode==='swap'?ui("Add images of the replacement. The rest of the shot stays in place."):'Add images of characters, products or clothing. Up to '+maxImages+' images.'}</small>
        </button>:<div className="mc-refs"><header>{ui("References ·")} {images.length}/{maxImages}
          <button onClick={()=>setImages([])}>{ui("Clear")}</button></header>
          <div>{images.map((f,i)=><button key={i} aria-label={'Remove @Image'+(i+1)} title={'Remove '+f.name} onClick={()=>setImages(images.filter((_,idx)=>idx!==i))}>
            <FilePreview file={f}/><small>{i+1}</small><VideoIcon name="close"/></button>)}
          {images.length<maxImages&&<button aria-label={ui("Add reference image")} onClick={()=>pick('image')}><VideoIcon name="plus"/></button>}</div>
          {images.length<maxImages&&<button onClick={()=>bulk.current?.click()}>{ui("Upload multiple images")}</button>}
        </div>}
        <input ref={bulk} type="file" hidden multiple accept="image/png,image/jpeg,image/webp" onChange={e=>{if(e.target.files?.length)drop(Array.from(e.target.files));e.target.value=''}}/>
        <Switch label="Prompt" checked={enabled} toggle={()=>enable(!enabled)}/>
        {enabled&&<textarea autoFocus value={prompt} aria-label={ui("Motion prompt")} rows={4} maxLength={1600}
          placeholder={ui("Direct the motion using @Video1 and @Image1…")} onChange={e=>setPrompt(e.target.value)}/>}
        <Menu label="Quality" value={quality} options={flash?['480p','720p']:['480p','720p','1080p']} choose={setQuality}/>
        <Switch label="Generate audio" checked={sound} toggle={()=>setSound(!sound)}/>
      </div>
      <footer>
        {error&&<p role="alert">{error}</p>}
        {provider.picker({busy:!!busy,price:'via fal'})}
        {provider.preview ? provider.simulate('ve-render',{blocked:!!busy||!source||!images.length}) : <>
          <small>{busy||engine+' · fal · Paid generation'}</small>
          <button className="ve-render" disabled={!!busy} data-ready={!!source&&images.length>0} onClick={prepare}>{ui("Generate")}</button>
        </>}
      </footer>
    </aside>
    <section className="ve-work" aria-label={ui("Motion workspace")}>
      <header className="ve-bar">
        <GenerationsButton selected={history} show={()=>showHistory(true)}/>
        <button aria-pressed={!history} onClick={()=>showHistory(false)}><VideoIcon name="web"/>{ui("Motion Library")}</button>
        {history&&gallery.controls}
      </header>
      {history?<>{gallery.selection}
        <div className="ve-feed" data-layout={gallery.layout} style={gallery.style}>
          {!gallery.visible.length&&<div className="ve-empty">{gallery.available.length?<><p>{ui("No matching videos")}</p><button onClick={gallery.clear}>{ui("Clear filters")}</button></>:
            <><p>{ui("Your generated videos will appear here.")}</p><button onClick={()=>showHistory(false)}>{ui("Browse motions")}</button></>}</div>}
          {gallery.visible.slice(0,limit).map(c=><ClipCard key={c.id} clip={c} actions={gallery.actions(c)} active={false} disabled={!!busy}
            player={player} onMeta={()=>{}} use={()=>void selectClip(c)} edit={()=>void selectClip(c)}/>)}
          {gallery.visible.length>limit&&<button onClick={()=>setLimit(n=>n+6)}>{ui("Load more")}</button>}
        </div>
      </>:<MotionLibrary owner={owner} selected={source?.libraryId} choose={libraryClip}/>}
    </section>
    {gallery.dialogs}
    {picker&&<AssetPicker owner={owner} video={picker==='video'} videoOnly={picker==='video'} selected={[]} close={()=>pick(undefined)}
      pick={async(blob,name,id)=>{
        const file=new File([blob],name,{type:blob.type})
        if(picker==='video'){
          setSource(await inspectVideo(file,id));warn('')
          if(!rows.current.has(id))rows.current.set(id,{id,name,blob,type:'video',date:new Date().toISOString()})
        }else await addImages([file])
      }}/>}
    <dialog className="ve-confirm" ref={confirm} aria-label={ui("Review motion")} onClose={()=>setReview(undefined)}>
      <h2>{modeLabels[mode]}</h2><p>{engine} · {quality} · {source?.seconds.toFixed(1)}{ui("s · Audio")} {sound?'on':'off'}</p>
      <p>{review?.prompt}</p>
      <p>{ui("Send")} {source?.file.name}, {images.length} {ui("image(s) and these instructions to fal? The connected account will be charged at the provider’s rate. The exact cost is unavailable.")}</p>
      <p>{ui("Keep this page open. Check fal history before retrying an interrupted request.")}</p>
      <div><button onClick={()=>confirm.current?.close()}>{ui("Cancel")}</button><button className="ve-render" onClick={()=>void submit()}>{ui("Send paid request")}</button></div>
    </dialog>
  </main>
}
