'use client'
import { useCopy } from '../../i18n'

import Link from 'next/link'
import { useStudioProvider } from '../../studio-provider'
import {useEffect,useRef,useState} from 'react'
import {GenerationsButton,VideoTabs,useVideoState} from '../video-session'
import {useRouter,useSearchParams} from 'next/navigation'
import {authClient} from '../../../lib/auth-client'
import {describe,isSeed,type QuickAction,panel,modelName,toolNames,type Settings,type Tool} from '../../../lib/video-edit'
import {useAppearance} from '../../appearance-settings'
import {libraryPreferences} from '../../assets/library-data'
import {storedMedia,storeMedia,type StoredMedia} from '../../assets/media-store'
import {AssetPicker} from '../../image/edit/asset-picker'
import {VideoIcon} from '../video-media'
import {Panel,referenceLabels} from './panel'
import {presets,emptyCast,type Cast,type EffectSlot,type Effect} from '../effects/presets'
import {Sketch} from './sketch'
import {ToolList,tools} from './tools'
import {useGallery} from './gallery'
import {ClipCard,type Clip,type Meta} from './clip'
import {sampleShots,shotSizes} from '../shot-details'

const samples:Clip[]=sampleShots.map(shot=>({
  id:shot.id,name:shot.name+'.mp4',description:shot.prompt,poster:shot.poster,url:'/media/'+shot.id+'.mp4',engine:shot.model
}))

type Standalone='upscale'|'effects'
export function VideoEditor({standalone}:{standalone?:Standalone}){
  const ui=useCopy()
  useAppearance()
  const session=authClient.useSession()
  const query=useSearchParams()
  if(session.isPending)return <main aria-busy="true"/>
  if(session.error&&session.error.status!==503)return <main role="alert">{ui("Could not load your session.")}</main>
  const owner=session.data?.user.id??null
  const tool=query.get('tool')
  const initial=tool&&Object.hasOwn(toolNames,tool)?tool as Tool:undefined
  return <Workspace key={owner} owner={owner} initial={standalone??initial} standalone={standalone}/>
}

function Workspace({owner,initial,standalone}:{owner:string|null,initial?:Tool,standalone?:Standalone}){
  const ui=useCopy()
  const scope=(standalone??'edit')+'.'
  const router=useRouter()
  const [tool,setTool]=useState(initial)
  const provider=useStudioProvider('video',1,{operation:tool??'edit'})
  const [,rememberTool]=useVideoState<Tool|undefined>(scope+'tool',initial)
  const [savedDrafts]=useVideoState(scope+'drafts',()=>new Map<Tool,{s:Settings,images:File[]}>())
  const [s,update]=useState(()=>initial&&savedDrafts.get(initial)?.s||panel(initial??'edit'))
  const [clips,setClips]=useState(samples)
  const [active,select]=useVideoState(scope+'active','')
  const [help,setHelp]=useVideoState(scope+'help',false)
  const [busy,lock]=useState(false)
  const [drag,dragging]=useState(false)
  const [error,warn]=useState('')
  const [picker,pick]=useState<'video'|'image'|EffectSlot>()
  const [sketch,draw]=useState(false)
  const [drawing]=useVideoState<{file?:File}>('effects.drawing',()=>({}))
  const [cast,setCast]=useVideoState<Cast>(scope+'cast',emptyCast)
  const [effect,setEffect]=useVideoState<Effect>(scope+'effect','Floating fall')
  const drafts=useRef(savedDrafts)
  const [images,setImages]=useState<File[]>(()=>initial&&savedDrafts.get(initial)?.images||[])
  useEffect(()=>{
    if(standalone==='effects'&&drawing.file){
      setCast({...emptyCast,Character:[drawing.file]})
      delete drawing.file
      setEffect('Custom')
      update({...panel('effects'),prompt:'Animate the sketched scene.'})
      setHelp(false)
    }
  },[standalone,drawing,setCast,setEffect,setHelp])
  useEffect(()=>{
    rememberTool(tool)
    if(tool)drafts.current.set(tool,{s,images})
  },[tool,s,images,rememberTool])
  const [metadata,setMeta]=useState<Record<string,Meta>>({})
  const [saved,save]=useState('')
  const [pageSize,setPageSize]=useState(6)
  const dialog=useRef<HTMLDialogElement>(null)
  const feed=useRef<HTMLDivElement>(null)
  const player=useRef<HTMLVideoElement>(null)
  const work=useRef<AbortController|null>(null)
  const urls=useRef(new Set<string>())
  const current=clips.find(c=>c.id===active)??clips[0]
  const meta=metadata[current.id]
  const cloud=s.engine!=='local'
  const seed=isSeed(s.engine),effects=tool==='effects'&&seed
  const refs=effects?Object.values(cast).flat():seed?images:[]
  const characters=cast.Character.length,locations=cast.Location.length
  const prompt=effects?[presets[effect][2],'Character @Image1.',locations?'Location @Image2.':'',
    ...cast.Products.map((_,i)=>'Product @Image'+(i+characters+locations+1)+'.'),s.prompt].filter(Boolean).join(' '):
    standalone==='upscale'&&s.engine!=='flux'?'':s.prompt
  const selected=!!active&&active===current.id
  const format=s.tool==='background'&&!s.mask?'WebM':s.format==='ProRes 10-bit'?'MOV':s.format==='EXR 16-bit'?'ZIP':'MP4'
  const ordered=[current,...clips.filter(c=>c!==current)]
  const gallery=useGallery(owner,ordered,busy,launch,ids=>{
    if(ids.includes(current.id)){useClip('');showFeed()}
  })
  const replayed=useRef(false)
  useEffect(()=>{
    const url=new URL(location.href)
    const id=url.searchParams.get('rerun')
    if(!id||replayed.current)return
    const result=gallery.available.find(c=>c.id===id&&c.recipe)
    if(!result)return
    replayed.current=true
    url.searchParams.delete('rerun')
    history.replaceState(null,'',url)
    launch(result,'regenerate')
  },[clips])
  function launch(c:Clip,action:QuickAction|'regenerate'|'reuse'){
    const replay=action==='regenerate'
    const recipe=c.recipe
    if(standalone&&(!replay||recipe?.settings?.tool!==standalone)){
      useClip(c.id)
      return
    }
    if(!standalone&&replay&&(recipe?.tool==='upscale'||recipe?.tool==='effects')){
      router.push('/video/'+recipe.tool+'?rerun='+encodeURIComponent(c.id))
      return
    }
    if(replay&&recipe?.tool==='motion'){
      router.push('/video?mode=motion&rerun='+encodeURIComponent(c.id))
      return
    }
    const stored=recipe?.settings
    const original=recipe?.source&&gallery.available.find(item=>item.id===recipe.source)
    if(replay&&stored&&(original||stored.tool==='effects'&&isSeed(stored.engine))){
      useClip(original?original.id:'')
      open(stored.tool)
      update({...panel(stored.tool,stored.engine),...stored})
      const files=recipe?.references??[]
      if(stored.tool==='effects'&&isSeed(stored.engine)){
        setEffect(recipe?.effect&&Object.hasOwn(presets,recipe.effect)?recipe.effect as Effect:'Custom')
        setCast({Character:files.slice(0,1),Location:recipe?.hasLocation?files.slice(1,2):[],Products:files.slice(recipe?.hasLocation?2:1)})
      }else setImages(files)
      save('Settings restored')
      return
    }
    useClip(c.id)
    if(standalone){
      warn('Original video unavailable. The result is selected as a new source.')
      return
    }
    if(action==='reuse'||replay){
      open('edit')
      update({...panel('edit'),prompt:stored?.prompt??(c.engine==='Upload'?'':c.description)})
      setImages([])
      if(replay)warn('Original settings unavailable. Review this clip as a new edit.')
    }else open(action)
  }
  function clip(row:StoredMedia):Clip{
    const sample=row.videoEdit?.tool==='sample'&&samples.find(c=>c.id===row.id)
    if(sample)return {...sample,blob:row.blob,recipe:row.videoEdit}
    const url=URL.createObjectURL(row.blob)
    urls.current.add(url)
    return {id:row.id,name:row.name,url,blob:row.blob,date:row.date,source:row.videoEdit?.source,recipe:row.videoEdit,
      engine:row.videoEdit?.engine??'Upload',description:row.videoEdit?.description??row.name}
  }
  useEffect(()=>{
    let live=true
    const sources=urls.current
    void storedMedia(owner).then(rows=>{
      if(!live)return
      const linked=new URLSearchParams(location.search).get('clip')
      const {states}=libraryPreferences(owner)
      if(states[active]?.trash)select('')
      if(linked){
        if(!states[linked]?.trash&&(rows.some(row=>row.type==='video'&&row.id===linked)||samples.some(c=>c.id===linked)))select(linked)
        else warn('This local clip is unavailable in this browser or account.')
      }
      const created=rows.filter(row=>row.type==='video')
        .sort((a,b)=>b.date.localeCompare(a.date)).map(clip)
      setClips(prev=>{
        const all=new Map<string,Clip>()
        for(const c of [...prev.filter(c=>c.blob),...created,...samples])if(!all.has(c.id))all.set(c.id,c)
        return [...all.values()]
      })
    }).catch(()=>{if(live)warn('Could not restore local videos. You can still import a clip.')})
    return ()=>{live=false;work.current?.abort();sources.forEach(url=>URL.revokeObjectURL(url));sources.clear()}
  },[owner])

  function showFeed(){
    setHelp(false)
    requestAnimationFrame(()=>feed.current?.scrollTo(0,0))
  }
  useEffect(()=>{
    if(standalone)return
    function sync(){
      if(location.pathname!=='/video/edit')return
      const name=new URLSearchParams(location.search).get('tool')
      const next=name&&Object.hasOwn(toolNames,name)?name as Tool:undefined
      if(!busy&&next!==tool){
        draw(false);pick(undefined);dialog.current?.close()
        open(next,false)
      }
    }
    sync()
    window.addEventListener('popstate',sync)
    return ()=>window.removeEventListener('popstate',sync)
  },[tool,initial,busy,s,images,standalone])
  function route(next?:Tool,replace=false){
    const url=new URL(location.href)
    if(next)url.searchParams.set('tool',next)
    else url.searchParams.delete('tool')
    if(url.href!==location.href){
      if(replace)history.replaceState(null,'',url)
      else history.pushState(null,'',url)
    }
  }
  function open(next?:Tool,navigate=true){
    if(next==='upscale'&&!standalone){
      router.push('/video/upscale'+(selected?'?clip='+encodeURIComponent(current.id):''))
      return
    }
    warn('');save('');showFeed()
    if(tool)drafts.current.set(tool,{s,images})
    if(navigate&&!standalone)route(next)
    setTool(next)
    const draft=next&&drafts.current.get(next)
    setImages(draft?.images??[])
    update(draft?.s??panel(next??'edit'))
  }
  function useClip(id:string){
    if(!id)player.current?.pause()
    gallery.clear();setPageSize(6)
    if(new URLSearchParams(location.search).has('clip')){
      const url=new URL(location.href);url.searchParams.delete('clip');history.replaceState(null,'',url)
    }
    if(id&&!busy&&matchMedia('(max-width:760px)').matches)window.scrollTo(0,0)
    warn('');save('');showFeed();select(id)
    if(id!==active)drafts.current.forEach(d=>{d.s={...d.s,start:0,end:0}})
    update(old=>({...old,start:0,end:0}))
  }
  function insert(row:StoredMedia){
    const added=clip(row)
    setClips(prev=>[added,...prev.filter(c=>c.id!==row.id)])
    useClip(row.id)
  }
  async function add(blob:Blob,name:string,id:string){
    if(!blob.type.startsWith('video/'))throw Error('Choose a video to edit.')
    if(clips.some(c=>c.id===id))useClip(id)
    else insert({id,blob,type:'video',name,date:new Date().toISOString()})
    if(!tool)open('edit')
  }
  function dropReference(slot:EffectSlot,files:File[]){
    if(busy||picker||!files.length)return
    if(files.some(f=>!['image/jpeg','image/webp','image/png'].includes(f.type)||f.size>5000000))
      return warn('Choose JPG, PNG or WebP images under 5 MB each.')
    if(slot==='Products'?cast.Products.length+files.length>3:files.length>1)return warn('Choose one character, one location and up to three products.')
    setCast({...cast,[slot]:slot==='Products'?[...cast.Products,...files]:files})
    warn('');save('')
  }
  function useFrame(video:HTMLVideoElement){
    if(video.readyState<2)return warn('Play the video first to load a frame.')
    video.pause()
    const canvas=document.createElement('canvas')
    const scale=Math.min(1,2048/Math.max(video.videoWidth,video.videoHeight))
    canvas.width=Math.round(video.videoWidth*scale);canvas.height=Math.round(video.videoHeight*scale)
    canvas.getContext('2d')!.drawImage(video,0,0,canvas.width,canvas.height)
    canvas.toBlob(blob=>{
      if(!blob)return warn('Could not read the frame.')
      dropReference('Character',[new File([blob],'frame.jpg',{type:blob.type})])
      if(matchMedia('(max-width:760px)').matches)window.scrollTo(0,0)
    },'image/jpeg',.92)
  }
  async function drop(file:File){
    if(busy)return
    if(!file.type.startsWith('video/'))return warn('Drop a video file here.')
    const row:StoredMedia={id:crypto.randomUUID(),blob:file,type:'video',name:file.name,date:new Date().toISOString()}
    try{await storeMedia(owner,[row]);await add(file,file.name,row.id)}
    catch{warn('Could not save your file. Check available browser storage.')}
  }
  function seek(value:number){
    const el=player.current
    if(el){el.pause();el.currentTime=value}
  }
  async function render(confirmed=false){
    if(cloud&&provider.preview)return
    if(busy||work.current||!tool)return
    warn('');save('')
    if(!effects&&!selected)return pick('video')
    if(effects&&!characters)return pick('Character')
    if(s.tool==='translate'&&s.from===s.language)return warn('Choose a different target language.')
    if((seed||s.engine==='sam')&&!prompt.trim())return warn('Describe your edit first.')
    if(prompt.length>2000)return warn('Shorten the prompt to fit 2,000 characters.')
    if(!effects&&seed&&current.blob&&!['video/mp4','video/quicktime'].includes(current.blob.type))return warn('Choose MP4 or MOV for Seedance.')
    if(!effects&&cloud&&current.blob&&current.blob.size>32*1024*1024)return warn('Choose a clip under 32 MB for fal.')
    if(!effects&&seed&&meta&&(meta.duration<1.8||meta.duration>30.2))return warn('Choose a clip between 2 and 30 seconds.')
    if(seed){
      const labels=referenceLabels(refs)
      if(labels.includes('@Image'+(s.engine==='flash'?11:31))||labels.includes('@Audio'+(s.engine==='flash'?6:11)))return warn('Remove extra references for this model.')
      if(refs.reduce((sum,f)=>sum+f.size,0)>40000000)return warn('Keep references under 40 MB in total.')
      const tags=prompt.match(/@(?:Image|Video|Audio)\d+/g)??[]
      if(tags.some(tag=>!(tag==='@Video1'&&!effects)&&!labels.includes(tag)))return warn('Check your @ references. A file is missing.')
    }
    if(s.engine==='flux'&&(meta?.duration>20||current.blob&&current.blob.type!=='video/mp4'))return warn('Use an MP4 up to 20 seconds for FLUX.3.')
    if(s.tool==='upscale'){
      if(!meta)return warn('Wait for the video to load or choose a playable clip.')
      const sizes:Record<string,number>={'2K':1440,'4K':2160,'6K':3240,'8K':4320}
      const target=sizes[s.quality]??parseInt(s.quality)
      if(target<=Math.min(meta.width,meta.height))return warn('Choose a higher resolution than the source.')
    }
    if(cloud&&!confirmed){dialog.current?.showModal();return}
    const controller=new AbortController()
    work.current=controller
    lock(true)
    player.current?.pause()
    try{
      const data=new FormData()
      const {signal}=controller
      if(!effects){
        const blob=current.blob??await (await fetch(current.url,{signal})).blob()
        if(blob.size>(cloud?32:150)*1024*1024)throw Error('Choose a clip under '+(cloud?'32':'150')+' MB.')
        data.set('video',blob,current.name)
        if(meta)data.set('shortEdge',String(Math.min(meta.width,meta.height)))
      }
      data.set('settings',JSON.stringify({...s,prompt}))
      if(cloud)data.set('confirm','fal')
      refs.forEach(f=>data.append('reference',f))
      const response=await fetch('/api/video/edit',{method:'POST',headers:{'X-Esquisse-Client':'studio'},body:data,signal})
      if(!response.ok){
        const detail=await response.json().catch(()=>null)
        throw Error(detail?.error??(cloud?'Check fal history before retrying.':'Export failed. Try a smaller video.'))
      }
      const output=await response.blob()
      if(output.type==='application/zip'&&output.size){
        const a=document.createElement('a')
        a.href=URL.createObjectURL(output);a.download=current.name.replace(/\.[^.]+$/,'')+'-frames.zip'
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
        return
      }
      if(!output.size||!output.type.startsWith('video/'))throw Error('No playable file received.')
      const ext=output.type.includes('webm')?'webm':output.type.includes('quicktime')?'mov':'mp4'
      const name=effects?effect+'.mp4':current.name.replace(/\.[^.]+$/,'')+'-'+tool+'.'+ext
      const row:StoredMedia={id:crypto.randomUUID(),type:'video',date:new Date().toISOString(),blob:output,name,enhanced:true,
        videoEdit:{tool,engine:modelName(s),settings:standalone==='upscale'?{...s,prompt}:s,references:refs,effect:effects?effect:undefined,hasLocation:!!locations,source:effects?undefined:current.id,description:toolNames[tool]+' · '+describe({...s,prompt})}}
      let persisted=true
      try{await storeMedia(owner,[row])}
      catch{persisted=false}
      if(signal.aborted)return
      insert(row)
      if(standalone)select('')
      else{
        drafts.current.delete(tool);route(undefined,true);setTool(undefined);setImages([]);update(panel('edit'))
      }
      if(persisted)save('Saved to My renders')
      else warn('Could not save to this browser. Download your result before leaving.')
      if(matchMedia('(max-width:760px)').matches)requestAnimationFrame(()=>feed.current?.scrollIntoView({block:'start'}))
    }catch(e){if(!controller.signal.aborted)warn(e instanceof Error?e.message:'Export failed.')}
    finally{lock(false);work.current=null}
  }

  return <main className={standalone?'ve ve-single ve-'+standalone:'ve'} aria-label={standalone==='effects'?ui("Video Effects"):standalone?ui("Video Upscale"):ui("Edit Video")} data-drag={drag}
    onDragOver={e=>{e.preventDefault();if(!picker&&!busy)dragging(true)}}
    onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))dragging(false)}}
    onDrop={e=>{
      dragging(false)
      if(e.defaultPrevented)return
      e.preventDefault()
      if(effects)dropReference('Character',Array.from(e.dataTransfer.files))
      else if(!picker&&e.dataTransfer.files[0])void drop(e.dataTransfer.files[0])
    }}>
    <aside className="ve-left">
      {!standalone&&<VideoTabs active="edit" busy={busy}/>}
      {!tool?<div className="ve-list"><ToolList open={open}/>{error&&<p role="alert">{error}</p>}</div>:
        <><div className="ve-settings" key={tool} inert={busy}>
          <Panel s={s} update={patch=>{warn('');update(prev=>({...prev,...patch}))}}
            clip={selected?current:undefined} meta={selected?meta:undefined} seek={seek}
            files={images} setFiles={setImages} pick={pick} clear={()=>useClip('')} back={standalone?undefined:()=>open()}
            reset={()=>{warn('');update(panel(tool));setImages([]);if(effects){setCast(emptyCast);setEffect('Floating fall')}}}
            draw={()=>{player.current?.pause();draw(true)}} cast={cast} setCast={setCast} dropReference={dropReference} effect={effect} setEffect={setEffect}/>
        </div>
        <footer>
          {error&&<p role="alert">{error}</p>}
          {busy?<><progress aria-label={ui("Rendering video")}/><span role="status">{cloud?ui("Waiting for fal…"):ui("Rendering locally…")}</span>
            {!cloud&&<button onClick={()=>work.current?.abort()}>{ui("Cancel export")}</button>}</>:
            <>{cloud&&provider.picker({price:'via fal'})}
            {cloud&&provider.preview ? provider.simulate('ve-render',{blocked:!selected}) : <>
              <small>{modelName(s)} · {cloud?'fal · Paid generation':ui("Local")}</small>
              <button className="ve-render" onClick={()=>void render()}>{cloud?ui("Generate"):'Export '+format}</button>
            </>}</>}
        </footer></>}
    </aside>
    <section className="ve-work" aria-label={ui("Video history")}>
      <header className="ve-bar">
        <GenerationsButton selected={!help} show={showFeed}/>
        <button aria-pressed={help} onClick={()=>{player.current?.pause();setHelp(true)}}><VideoIcon name="book"/>{ui("How it works")}</button>
        {saved==='Settings restored'?<span role="status">{saved}</span>:saved&&<a href="/assets?section=enhanced" role="status">{saved}</a>}
        {!standalone&&<button className="ve-upload" disabled={busy} onClick={()=>pick('video')}><VideoIcon name="upload"/>{ui("Upload")}</button>}
        {!help&&gallery.controls}
      </header>
      {!help&&gallery.selection}
      {help?<div className="ve-guide">
        {standalone==='effects'?<>
          <h2>{ui("Create a video effect")}</h2>
          <p>{ui("Choose More presets to browse camera moves, motion and lighting. The clips show sample footage. Each preset adds instructions to your prompt.")}</p>
          <p>{ui("Choose a character image or pause a video in My generations and select Use frame. Add a location and up to three products if you want to include them.")}</p>
          <p>{ui("Choose your framing, duration, quality and sound. Review the preset and reference order before sending a paid request to fal. Rerun restores saved inputs for review.")}</p>
          <p>{ui("For local color effects, choose FFmpeg and select a video instead.")}</p>
          <button disabled={busy} onClick={()=>{showFeed();pick(effects?'Character':'video')}}>{effects?ui("Choose character"):ui("Choose video")}<VideoIcon name="arrow"/></button>
        </>:standalone?<>
          <h2>{ui("Upscale a video")}</h2>
          <p>{ui("Drop a video here, choose one from Assets or select Use source in My generations. Your original stays in the library.")}</p>
          <p>{ui("Choose a resolution higher than the source. FLUX.3 accepts MP4 clips up to 20 seconds. Choose Precise for faithful detail or Creative to add texture. The prompt is optional.")}</p>
          <p>{ui("Review the request before sending a clip to fal for paid processing. For a local MP4 export, choose FFmpeg. Use Before on a result to compare it with the original.")}</p>
          <button disabled={busy} onClick={()=>{showFeed();pick('video')}}>{ui("Choose video")}<VideoIcon name="arrow"/></button>
        </>:<>
        <h2>{ui("Choose a clip and an editing tool")}</h2>
        <p>{ui("Drop a video anywhere, pick one from Assets with Upload, or start with a sample. Use the clip controls to play and scrub. Select Use source to work on another clip.")}</p>
        <p>{ui("Local exports run on the Studio computer. Preview color and framing in the player, then export to see the final processing. Originals stay available. Select a result to edit it again.")}</p>
        <p>{ui("Use the menu on a clip to translate dialogue, change the voice, adjust lighting or recolor the scene. Rerun restores saved inputs for review. Reuse starts from the result.")}</p>
        <p>{ui("AI models require a connected fal pilot account. Review each paid request before sending footage.")}</p>
        {tools.map(([id,text])=><button key={id} disabled={busy} onClick={()=>open(id)}><strong>{toolNames[id]}</strong>{text}<VideoIcon name="arrow"/></button>)}
        </>}
      </div>:<div className={standalone?'vc-feed':'ve-feed'} ref={feed} data-layout={gallery.layout} style={standalone?shotSizes(gallery.size):gallery.style}>
        <div className={standalone?'vc-feed-cards':'ve-feed-cards'}>
        {!gallery.visible.length&&<div className="ve-empty">{ui("No matching videos")}<button onClick={gallery.clear}>{ui("Clear filters")}</button><Link href="/assets?section=trash">{ui("Open trash")}</Link></div>}
        {gallery.visible.slice(0,pageSize).map(clip=><ClipCard standalone={standalone} useFrame={effects?useFrame:undefined} key={clip.id} clip={clip} actions={gallery.actions(clip)} active={tool?selected&&clip.id===current.id:clip.id===gallery.visible[0]?.id} disabled={busy}
          source={gallery.available.find(c=>c.id===clip.source)} player={player} s={clip.id===current.id&&tool&&selected?s:undefined}
          onMeta={info=>setMeta(old=>({...old,[clip.id]:info}))} use={()=>useClip(clip.id)} edit={()=>standalone?pick('video'):open()}/>)}
        {gallery.visible.length>pageSize&&<button onClick={()=>setPageSize(n=>n+6)}>{ui("Load more")}</button>}
        </div>
      </div>}
    </section>
    {gallery.dialogs}
    {sketch&&<Sketch key={active} clip={selected?current:undefined} close={()=>draw(false)} choose={()=>pick('video')}
      apply={(f,create)=>{
        draw(false)
        if(create){
          drawing.file=f
          router.push('/video/effects')
        }else{
          const tag=referenceLabels([...images,f]).at(-1)
          setImages([...images,f]);update({...s,prompt:(s.prompt+' Use '+tag+' as a drawing guide for @Video1. Omit the sketch lines.').trim()})
        }
      }}/>}
    {picker&&<AssetPicker owner={owner} audio={picker==='image'} video={picker==='video'} videoOnly={picker==='video'} selected={[]}
      close={()=>pick(undefined)} pick={async(blob,name,id)=>{
        if(picker==='video')return add(blob,name,id)
        if(picker!=='image'&&!['image/jpeg','image/png','image/webp'].includes(blob.type))throw Error('Choose a JPG, PNG or WebP image.')
        const audio=blob.type.startsWith('audio/')
        if(audio&&!['audio/wav','audio/x-wav','audio/mpeg','audio/mp3'].includes(blob.type))throw Error('Use WAV or MP3 audio.')
        if(blob.size>(audio?15000000:5000000))throw Error(audio?'Choose audio under 15 MB.':'Choose an image under 5 MB.')
        const file=new File([blob],name,{type:blob.type})
        if(picker==='image')setImages(old=>[...old,file])
        else{
          setCast({...cast,[picker]:picker==='Products'?[...cast.Products,file]:[file]})
          warn('');save('')
        }
      }}/>}
    <dialog ref={dialog} className="ve-confirm" aria-label={ui("Review generation")}>
      <h2>{modelName(s)} {ui("· fal")}</h2><p>{effects?effect:current.name} · {tool&&toolNames[tool]}</p>
      <p>{describe({...s,prompt})}{seed&&' · Audio '+(s.sound?'on':'off')}{effects&&' · '+s.ratio+' · '+s.extra+'s'}</p>
      {s.engine==='byte'&&s.tier==='Pro'&&<p>{ui("Pro uses the premium processing tier. Review the provider price before confirming.")}</p>}
      <p>{ui("Send")} {s.engine==='voice'?'only this clip’s audio track':effects?'the selected images':'this video'}{seed?' with your prompt and '+refs.length+' references':''} {ui("to fal? The connected account will be billed at the provider’s rate. The exact cost is unavailable.")}</p>
      <p>{ui("Keep this page open until delivery. If interrupted, check fal history before trying again.")}</p>
      <div><button onClick={()=>dialog.current?.close()}>{ui("Cancel")}</button><button className="ve-render" onClick={()=>{dialog.current?.close();void render(true)}}>{ui("Send paid request")}</button></div>
    </dialog>
  </main>
}
