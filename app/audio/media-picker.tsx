import { Label } from '../i18n'
import {AudioIcon} from './marks'
import {useEffect,useRef,useState} from 'react'
import {VideoIcon} from '../video/video-media'
import {show} from './speech-pickers'
import type {Take,AudioMode} from './speech-takes'

export const accepted=['audio/wav','audio/x-wav','audio/mpeg','audio/mp3','audio/mp4','audio/x-m4a','video/mp4','video/quicktime','video/webm','video/x-m4v']
const tabs=['Uploads','Video Generations','Liked']
const sorting=['Last created','Last used','First created']
function useUrl(file?:Blob){
  const [url,set]=useState('')
  useEffect(()=>{
    if(!file){set('');return}
    const src=URL.createObjectURL(file)
    set(src)
    return ()=>URL.revokeObjectURL(src)
  },[file])
  return url
}
function Thumbnail({file,select}:{file:File;select:()=>void}){
  const url=useUrl(file)
  return <button type="button" aria-label={file.name} title={file.name} onClick={select}>
    {file.type.startsWith('video/')?<video src={url||undefined} muted preload="metadata" playsInline/>:<><AudioIcon name="media"/><small>{file.name}</small></>}
    <b><AudioIcon name="play"/></b>
  </button>
}
export function MediaPicker({mode,uploads,file,takes,choose}:{mode:AudioMode;uploads:File[];file?:File;takes:Take[];choose:(f?:File)=>void}){
  const sfx=mode==='sfx'
  const video=file?.type.startsWith('video/')
  const title=sfx?'Upload a video to add SFX':mode==='voice'?'Upload audio or video':'Upload a video to translate'
  const [tab,setTab]=useState(tabs[0])
  const [filter,toggle]=useState(false)
  const [sort,setSort]=useState(sorting[0])
  const input=useRef<HTMLInputElement>(null)
  const panel=useRef<HTMLDivElement>(null)
  const preview=useRef<HTMLDialogElement>(null)
  const url=useUrl(file)
  function select(f?:File){
    panel.current?.hidePopover()
    if(f)choose(f)
  }
  const sources=tab==='Uploads'?uploads:takes.filter(t=>t.date&&t.audio?.type.startsWith('video/')&&(tab!=='Liked'||t.liked))
    .map(t=>new File([t.audio!],t.script.slice(0,40)+'.mp4',{type:t.audio!.type,lastModified:Date.parse(t.date!)}))
  const files=sources.filter(f=>!sfx||f.type.startsWith('video/'))
  if(sort!=='Last used')files.sort((a,b)=>(sort==='Last created'?-1:1)*(a.lastModified-b.lastModified))
  return <div className="hf-source">
    <input hidden ref={input} type="file" aria-label={sfx?'Upload video':'Upload audio or video'} accept={accepted.filter(t=>!sfx||t.startsWith('video/')).join(',')}
      onChange={e=>{select(e.target.files?.[0]);e.target.value=''}}/>
    {!file?<button className="sp-upload-trigger" type="button" aria-label={title} onClick={e=>{
      setTab(tabs[0]);toggle(false)
      const box=panel.current!
      show(box,e.currentTarget,657,545,true)
      if(sfx&&innerWidth>760){box.style.top='min(134px,16vh)';box.style.left=Math.min(77,innerWidth-box.offsetWidth-12)+'px'}
    }} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();select(e.dataTransfer.files[0])}}>
      <i className="vc-orb"><AudioIcon name={mode==='voice'?'media':sfx?'clip':'dub'}/></i>
      <strong>{title}</strong><span><Label text="Up to 10 minutes"/></span>
    </button>:<div className="hf-preview" title={file.name}>
      {url&&(video?<video muted playsInline src={url} preload="metadata"/>:<audio src={url} controls/>)}
      {video&&<button type="button" aria-label="Preview" onClick={()=>preview.current?.showModal()}><AudioIcon name="play"/></button>}
      <button type="button" aria-label="Remove recording" onClick={()=>choose()}><VideoIcon name="close"/></button>
      <dialog ref={preview} aria-label="Preview video" onClose={()=>preview.current?.querySelector('video')?.pause()}>
        <button type="button" onClick={()=>preview.current?.close()} aria-label="Close preview"><VideoIcon name="close"/></button>
        {url&&video&&<video controls playsInline src={url}/>}
      </dialog>
    </div>}
    <div className="sp-fly hf-assets" ref={panel} popover="auto" role="dialog" aria-label="Select media">
      <nav>{tabs.map(t=><button type="button" key={t} aria-pressed={tab===t} onClick={()=>{setTab(t);toggle(false)}}>{t}</button>)}
        <button type="button" aria-label="Close assets picker" onClick={()=>panel.current?.hidePopover()}><VideoIcon name="close"/></button></nav>
      <section><header>{tab}<button type="button" aria-expanded={filter} onClick={()=>toggle(!filter)}><AudioIcon name="filter"/><Label text="Filter"/></button>
        {filter&&<div className="hf-options hf-filter"><small><Label text="Sort by"/></small>{sorting.map(t=><button type="button" key={t} aria-pressed={sort===t} onClick={()=>{setSort(t);toggle(false)}}>{t}{sort===t&&<b>✓</b>}</button>)}</div>}
      </header>
      <div className="hf-thumbs">
        {tab==='Uploads'&&<button type="button" onClick={()=>input.current?.click()}><i className="vc-orb"><AudioIcon name="upload"/></i><Label text="Upload file"/></button>}
        {files.map((f,i)=><Thumbnail file={f} key={i} select={()=>select(f)}/>)}
        {tab!=='Uploads'&&!files.length&&<p><Label text="No"/> {tab==='Liked'?'liked videos':'videos'} <Label text="yet"/></p>}
      </div></section>
    </div>
  </div>
}
