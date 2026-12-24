import { Label } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import type { Shot } from '../../lib/shot-catalog'
import { CommunityIcon as Icon } from './icons'
import { Favorite } from './favorite'
import { displayRatio, draftUrl, shotPrompt } from './recreate'
import { Comments } from './shot-comments'
import { loadLibrary } from '../image/reference-library'
import './shot-details.css'

function References({shot,owner,zoom}:{shot:Shot;owner?:string;zoom:(url:string)=>void}){
  const originals=shot.asset?.receipt?.quote.references
  const files=shot.asset?.videoEdit?.references
  const [images,setImages]=useState<{name:string;url?:string}[]>([])
  useEffect(()=>{
    if(originals?.length&&owner){
      void loadLibrary(owner).then(library=>setImages(originals.map(ref=>({
        name:ref.name,url:library.find(i=>i.id===ref.id&&i.digest===ref.digest)?.data
      })))).catch(()=>setImages(originals.map(({name})=>({name}))))
    }else if(files?.length){
      const refs=files.filter(f=>f.type.startsWith('image/')).map(f=>({name:f.name,url:URL.createObjectURL(f)}))
      setImages(refs)
      return ()=>refs.forEach(ref=>URL.revokeObjectURL(ref.url))
    }
  },[files,originals,owner])
  const original=!!shot.asset?.receipt||!!shot.asset?.videoEdit?.settings
  if(original&&!images.length)return null
  return <section className="sd-refs">
    <h3><Icon name="image"/>{original?'References':'Recreate reference'}</h3>
    <div>{original?images.map((image,i)=>image.url?<button key={i} onClick={()=>zoom(image.url!)}>
      <img src={image.url} alt={image.name}/></button>:<small key={i}>{image.name} <Label text="unavailable"/></small>):
      <button onClick={()=>zoom(shot.video||shot.image!)} aria-label="View reference">
        {shot.image?<img src={shot.image} alt=""/>:<video src={shot.video} muted preload="metadata"/>}
        {shot.video&&<Icon name="play"/>}
      </button>}
    </div>
  </section>
}

export function ShotDetails({shot,owner,saved,toggle,index,total,move,close}:{
  shot:Shot;owner?:string;saved:boolean;toggle:()=>void;index:number;total:number;move:(index:number)=>void;close:()=>void
}){
  const ref=useRef<HTMLDialogElement>(null)
  const video=useRef<HTMLVideoElement>(null)
  const [comments,showComments]=useState(false)
  const [zoom,preview]=useState('')
  const [size,measure]=useState({w:0,h:0,duration:0})
  const [notice,notify]=useState('')
  const [expanded,expand]=useState(false)
  const [failed,fail]=useState(false)
  const {asset}=shot
  const prompt=shotPrompt(shot)
  const suggested=!!shot.video&&!asset?.videoEdit?.settings?.prompt&&!asset?.motion?.prompt||!!asset&&!shot.video&&!asset.receipt
  const media=shot.video||shot.image!
  const source=asset?'Your profile':shot.source
  useEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)void video.current?.play().catch(()=>{})
    return ()=>dialog.close()
  },[])
  useEffect(()=>{
    if(!notice)return
    const timer=setTimeout(()=>notify(''),2200)
    return ()=>clearTimeout(timer)
  },[notice])
  async function copy(value:string,message:string){
    try{await navigator.clipboard.writeText(value);notify(message)}
    catch{notify('Clipboard unavailable')}
  }
  const details=[
    ['Feature',asset?.videoEdit?.tool|| (shot.video?'Video':'Image')],
    ['Model',asset?.receipt?.model||asset?.videoEdit?.engine],
    ['Resolution',asset?.receipt?.quote.settings?.resolution],
    ['Sound',shot.sound===undefined?undefined:shot.sound?'On':'Off'],
    ['Duration',size.duration?Number(size.duration.toFixed(1))+' s':undefined],
    ['Aspect ratio',size.w?displayRatio(size.w,size.h):undefined],
    ['Size',size.w?size.w+' × '+size.h:undefined],
    ['Created',asset&&new Date(asset.date).toLocaleDateString('en',{month:'short',day:'numeric',year:'numeric'})]
  ]
  return <dialog ref={ref} className="sd" aria-label="Shot details"
    onCancel={e=>{e.preventDefault();if(zoom)preview('');else close()}}
    onKeyDown={e=>{
      if(zoom||!(e.target instanceof HTMLElement)||e.target.matches('input,textarea,video'))return
      if(e.key==='ArrowRight'&&index+1<total)move(index+1)
      if(e.key==='ArrowLeft'&&index>0)move(index-1)
    }}>
    {shot.image&&<img className="sd-back" src={shot.image} alt=""/>}
    <section className="sd-stage">
      {failed?<p role="alert"><Label text="This shot could not be loaded."/></p>:shot.video?
        <video ref={video} controls playsInline muted loop poster={shot.image} src={shot.video} aria-label={shot.name}
          onError={()=>fail(true)} onLoadedMetadata={({currentTarget:v})=>measure({w:v.videoWidth,h:v.videoHeight,duration:v.duration})}/>:
        <img src={shot.image} alt={shot.name} onError={()=>fail(true)}
          onLoad={({currentTarget:i})=>measure({w:i.naturalWidth,h:i.naturalHeight,duration:0})}/>}
      <button aria-label="Previous shot" disabled={!index} onClick={()=>move(index-1)}><Icon name="left"/></button>
      <button aria-label="Next shot" disabled={index===total-1} onClick={()=>move(index+1)}><Icon name="right"/></button>
    </section>
    <aside className="sd-side">
      <header>
        {source==='Esquisse'?<img src="/esquisse-logo.png" alt=""/>:<i>{source[0]}</i>}
        <div><strong>{source}</strong><h2 title={shot.name}>{shot.name}</h2></div>
        <button aria-label="Close shot" onClick={close}><Icon name="close"/></button>
      </header>
      {!asset&&<div className="sd-tabs">
        <button aria-pressed={!comments} onClick={()=>showComments(false)}><Icon name="info"/><Label text="Info"/></button>
        <button aria-pressed={comments} onClick={()=>showComments(true)}><Icon name="comment"/><Label text="Comments"/></button>
      </div>}
      <div className="sd-scroll" key={comments?'comments':'info'}>
        {comments?<Comments id={shot.id} signedIn={!!owner}/>:<>
          <References shot={shot} owner={owner} zoom={url=>{video.current?.pause();preview(url)}}/>
          <section>
            <h3><Icon name="prompt"/>{suggested?'Suggested prompt':'Prompt'}
              <button onClick={()=>copy(prompt,'Prompt copied')}><Icon name={notice==='Prompt copied'?'check':'copy'}/><Label text="Copy"/></button>
            </h3>
            <div className="sd-prompt">
              <p data-folded={prompt.length>280&&!expanded}>{prompt}</p>
              {prompt.length>280&&<button onClick={()=>expand(!expanded)}>{expanded?'Show less':'See all'}</button>}
            </div>
          </section>
          <details open><summary><Icon name="info"/><Label text="Details"/></summary>
            <dl>{details.map(([key,value])=>value&&<div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
          </details>
          {shot.credits&&<a href={shot.credits} target="_blank" rel="noreferrer"><Label text="Source credits"/> <Icon name="open"/></a>}
          {shot.studio&&<a href={shot.studio}><Label text="Open in Video Studio"/> <Icon name="open"/></a>}
        </>}
      </div>
      <footer>
        {notice&&<div role="status">{notice}</div>}
        <a className="sd-upscale" href={'/upscale?media='+encodeURIComponent(asset?.id??'shot-'+shot.id)}><Icon name="expand"/><Label text="Upscale"/></a>
        <a className="sd-recreate" href={draftUrl(shot)}><Icon name="recreate"/><Label text="Recreate"/></a>
        {!asset&&<a className="sd-pack" href={'/packs?shot='+encodeURIComponent(shot.id)}><Icon name="packs"/><Label text="Create a pack"/></a>}
        <div className="sd-actions">
          <a download={asset?.name??''} href={asset?.download||media}><Icon name="download"/><Label text="Download"/></a>
          <Favorite shot={shot} saved={saved} toggle={toggle}/>
          {!asset&&<button aria-label="Copy shot link" title="Copy shot link" onClick={()=>copy(location.href,'Link copied')}><Icon name="share"/></button>}
        </div>
      </footer>
    </aside>
    {zoom&&<button className="sd-zoom" aria-label="Close reference" onClick={()=>preview('')}>
      {zoom===shot.video?<video src={zoom} muted autoPlay playsInline loop/>:<img src={zoom} alt="Reference"/>}<Icon name="close"/>
    </button>}
  </dialog>
}
