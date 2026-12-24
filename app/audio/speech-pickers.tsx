'use client'
import { useCopy } from '../i18n'

import { useId, useRef, useState, type CSSProperties } from 'react'
import { cast, modelIds, speechModels, type SpeechModel } from '../../lib/speech-catalog'
import { VideoIcon } from '../video/video-media'
import { SearchIcon } from '../studio-search'
import { asset } from '../gallery'
import { authClient } from '../../lib/auth-client'
import type { Take } from './speech-takes'
import {SoundMark} from './marks'
import { ModelChoices, type ModelRouting } from '../studio-provider'

export function ModelMark({model}:{model:SpeechModel}) {
  const family=speechModels[model].family
  return <i className="sp-mark" aria-hidden="true"><SoundMark name={family}/></i>
}

export function show(panel:HTMLElement, anchor:HTMLElement, width:number, height:number, atTop=false) {
  const rect=anchor.getBoundingClientRect()
  const form=anchor.closest('form')!.getBoundingClientRect()
  const mobile=innerWidth<761
  const available=innerWidth-form.right-24
  const sideBySide=!mobile && available>=320
  panel.style.width=Math.min(width,sideBySide?available:innerWidth-24)+'px'
  panel.style.left=(sideBySide?form.right+8:12)+'px'
  panel.style.top=Math.max(10,Math.min(mobile?54:atTop?form.top:rect.bottom-height,innerHeight-Math.min(height,innerHeight-72)-10))+'px'
  panel.showPopover()
}

export function ModelPicker({model,change,routing}:{model:SpeechModel;change:(model:SpeechModel)=>void;routing:ModelRouting}) {
  const ui=useCopy()
  const panel=useRef<HTMLDivElement>(null)
  const id=useId()
  const [query,setQuery]=useState('')
  const [open,setOpen]=useState(false)
  const filtered=modelIds.filter(key => speechModels[key].name.toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="sp-choice sp-model"><button type="button" aria-label={'Model: '+(routing.label??speechModels[model].name)} aria-expanded={open} aria-controls={id} onClick={e=>{
    if (open) {panel.current?.hidePopover();return}
    setQuery('');show(panel.current!,e.currentTarget,368,510);panel.current?.querySelector('input')?.focus()
  }}><small>{ui("Model")}</small><strong>{routing.label??speechModels[model].name} <ModelMark model={model}/></strong><VideoIcon name="arrow"/></button>
    <div id={id} popover="auto" ref={panel} className="sp-fly sp-model-list" aria-label={ui("Speech models")} onToggle={e=>setOpen(e.newState==='open')}>
      <label className="sp-search"><SearchIcon/><input aria-label={ui("Search speech models")} placeholder={ui("Search…")} value={query} onChange={e=>setQuery(e.target.value)}/></label>
      {!query.trim() && <ModelChoices routing={routing} close={()=>panel.current?.hidePopover()}/>}
      <div className="sp-model-results"><small>{ui("Featured models")}</small>{filtered.map(key=><button type="button" key={key} aria-pressed={!routing.mode && model===key} onClick={()=>{
        change(key);panel.current?.hidePopover()
      }}><ModelMark model={key}/><span><strong>{speechModels[key].name}</strong><small>{speechModels[key].detail}</small></span></button>)}
      {!filtered.length && <p>{ui("No matching models")}</p>}</div>
    </div></div>
}

const libraryTabs=['Voices','Uploads','Image generations','Audio generations'] as const
type LibraryTab=typeof libraryTabs[number]
type Props={model:SpeechModel; files:File[]; voiceIds:string[]; takes:Take[]; add:(files:File[])=>void; remove:(index:number)=>void; select:(id:string)=>void}
export function SpeechMedia({model,files,voiceIds,takes,add,remove,select}:Props) {
  const ui=useCopy()
  const panel=useRef<HTMLDivElement>(null)
  const upload=useRef<HTMLInputElement>(null)
  const preview=useRef<HTMLAudioElement>(null)
  const [playing,setPlaying]=useState('')
  const [tab,setTab]=useState<LibraryTab>('Voices')
  const [filter,setFilter]=useState('All')
  const [filterOpen,setFilterOpen]=useState(false)
  const [open,setOpen]=useState(false)
  const [error,setError]=useState('')
  const [images,setImages]=useState<{id:string;prompt:string}[]>([])
  const {data:session}=authClient.useSession()
  const [uploads,setUploads]=useState<File[]>([])
  const id=useId()
  const currentFamily=speechModels[model].family
  const canAttach=currentFamily==='Seed'
  const canCast=canAttach || currentFamily==='ElevenLabs'
  const count=files.length+voiceIds.length

  function attach(list:File[]) {
    add(list)
    setUploads(previous=>Array.from(new Map([...previous,...list.filter(f=>validMedia(f))].map(f=>[f.name+f.size,f])).values()))
  }
  async function switchTab(next:LibraryTab) {
    preview.current?.pause();setTab(next);setError('');setFilterOpen(false)
    if (next!=='Image generations') return
    try {
      if (session?.user) {
        const res=await fetch('/api/studio/gallery',{cache:'no-store'})
        if (!res.ok) throw Error()
        setImages(await res.json())
      } else {
        const rows=[]
        for (const key of Object.keys(localStorage).filter(key=>key.startsWith('esquisse.gallery.v1.'))) {
          try { const row=JSON.parse(localStorage.getItem(key)!); if(row?.id && row.prompt) rows.push(row) } catch { /* Skip invalid receipts. */ }
        }
        setImages(rows)
      }
    } catch {setError('Could not load your images.')}
  }
  const recordings=takes.filter(t=>t.date && t.audio?.type.startsWith('audio/'))
  return <div className="sp-upload" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();attach(Array.from(e.dataTransfer.files))}}>
    <button className="sp-upload-trigger" type="button" aria-label={ui("Upload media")} aria-expanded={open} aria-controls={id} onClick={e=>{
      if(open){panel.current?.hidePopover();return}
      void switchTab('Voices');show(panel.current!,e.currentTarget,656,550,true)
    }}><small>{ui("Optional")}</small><span className="sp-upload-icons" aria-hidden="true"><i><VideoIcon name="audio"/></i><i>♫</i><i><VideoIcon name="photo"/></i></span>
      <strong>{ui("Upload media")}</strong><span>{ui("Up to 3 voices, audio clips or images")}</span></button>
    {count>0 && <ul>{voiceIds.map(key=><li key={key}><VideoIcon name="audio"/><span>{cast.find(v=>v.id===key)?.name}</span><button type="button" aria-label={'Remove '+cast.find(v=>v.id===key)?.name} onClick={()=>select(key)}>×</button></li>)}
      {files.map((f,i)=><li key={i}><VideoIcon name={f.type.startsWith('image/')?'photo':'audio'}/><span>{f.name}</span><button type="button" aria-label={'Remove '+f.name} onClick={()=>remove(i)}>×</button></li>)}</ul>}
    <div popover="auto" id={id} ref={panel} className="sp-fly sp-library" onToggle={e=>{setOpen(e.newState==='open');if(e.newState==='closed') preview.current?.pause()}}>
      <nav aria-label={ui("Media library")}><div>{libraryTabs.map(name=><button key={name} type="button" aria-pressed={tab===name} onClick={()=>void switchTab(name)}>{name}</button>)}</div>
        <button type="button" aria-label={ui("Close media library")} onClick={()=>panel.current?.hidePopover()}><VideoIcon name="close"/></button></nav>
      <section><header><strong>{tab}</strong>{tab==='Voices' && <button type="button" aria-expanded={filterOpen} onClick={()=>setFilterOpen(!filterOpen)}><VideoIcon name="filter"/>{filter==='All'?ui("Filter"):filter}</button>}</header>
        {filterOpen && <div className="sp-filter-voices">{['All','Female','Male','Neutral'].map(option=><button key={option} type="button" aria-pressed={filter===option} onClick={()=>{setFilter(option);setFilterOpen(false)}}>{option}</button>)}</div>}
        {tab==='Voices' && <div className="sp-cast">
          {canAttach && <button type="button" className="sp-custom" onClick={()=>{upload.current!.accept='audio/mpeg,audio/wav,audio/x-wav';upload.current!.click()}}><VideoIcon name="audio"/>{ui("Add custom voice")}</button>}
          {cast.map((v,i)=> (filter==='All' || v.gender===filter.toLowerCase()) && <div className="sp-voice" key={v.id} style={{'--hue':[43,29,170,182,222,323,270,42,158,330,210,280,17,180][i]} as CSSProperties}>
            <button type="button" disabled={!canCast || (!voiceIds.includes(v.id) && (count>=3 || (!canAttach && voiceIds.length>0)))} aria-pressed={voiceIds.includes(v.id)} aria-label={'Select '+v.name} onClick={()=>select(v.id)}><i/><span><strong>{v.name}</strong><small>{v.gender}</small></span></button>
            <button type="button" className="sp-audition" aria-label={(playing===v.id?'Pause ':'Preview ')+v.name} onClick={()=>{
              const player=preview.current!
              if (playing===v.id){player.pause();return}
              player.src=v.preview;player.play().then(()=>setPlaying(v.id)).catch(()=>setError(ui("This preview could not be played.")))
            }}><b>{playing===v.id?'Ⅱ':'▶'}</b><span aria-hidden="true">{Array.from({length:34},(_,n)=><i key={n} style={{height:(3+12*Math.abs(Math.sin(n*.64+i)*Math.cos(n*.29)))+'px'}}/>)}</span></button></div>)}</div>}
        {tab==='Uploads' && <div className="sp-assets"><button type="button" disabled={!canAttach || count>=3} onClick={()=>{upload.current!.accept=mediaTypes;upload.current!.click()}}><VideoIcon name="plus"/>{ui("Upload files")}</button>
          {uploads.map(f=><button type="button" key={f.name+f.size} disabled={!canAttach || count>=3 || files.includes(f)} onClick={()=>add([f])}><VideoIcon name={f.type.startsWith('image/')?'photo':'audio'}/>{f.name}</button>)}</div>}
        {tab==='Image generations' && <div className="sp-assets">{!images.length && <p>{ui("Your generated images will appear here.")}</p>}{images.map(row=><button key={row.id} type="button" disabled={!canAttach || count>=3} onClick={async()=>{
          try {const response=await fetch(asset('image',row.id));if(!response.ok) throw Error();const image=await response.blob();attach([new File([image],row.prompt.slice(0,60),{type:image.type})])} catch {setError(ui("This image is unavailable."))}
        }}><img src={asset('image',row.id)} alt=""/>{row.prompt}</button>)}</div>}
        {tab==='Audio generations' && <div className="sp-assets">{!recordings.length && <p>{ui("Your generated audio will appear here.")}</p>}{recordings.map(t=><button key={t.id} type="button" disabled={!canAttach || count>=3} onClick={()=>attach([new File([t.audio!],t.script.slice(0,45)+'.'+t.settings.format,{type:t.audio!.type})])}><VideoIcon name="audio"/>{t.script}</button>)}</div>}
        {!canAttach && <p className="sp-library-note">{canCast?ui("Select one library voice for ElevenLabs."):ui("This model uses its built-in voice.")}</p>}
        {error && <p role="status">{error}</p>}
      </section>
      <audio ref={preview} onEnded={()=>setPlaying('')} onPause={()=>setPlaying('')}/>
      <input ref={upload} hidden type="file" multiple accept={mediaTypes} aria-label={ui("Choose media files")} onChange={e=>{attach(Array.from(e.target.files??[]));e.target.value=''}}/>
    </div></div>
}
export const mediaTypes='audio/mpeg,audio/wav,audio/x-wav,image/png,image/webp,image/jpeg'
export function validMedia(f:File){return mediaTypes.split(',').includes(f.type) && f.size<=10*1024*1024}
