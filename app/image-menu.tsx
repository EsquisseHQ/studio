import { useCopy } from './i18n'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { imageFeatures, imageToolUrl } from '../lib/image-tools'
import { studioImageModels, type StudioModelId } from '../lib/studio-image-models'
import { ModelMark } from './image/model-mark'
import { translator, useLanguage } from './language'

const shortcuts:StudioModelId[]=['nano-banana-pro','nano-banana-2.1','gpt-image-2.6-sunburst','gpt-image-2.6-flare','seedream-5.5']
const allModels=[...shortcuts,...studioImageModels.map(model=>model.id).filter(id=>!shortcuts.includes(id))]

const icons:Record<string,string> = {
  upscale:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6 M8 16l8-8 M11 8h5v5',
  inpaint:'M5 15l9-9 4 4-9 9H5z M16 4l2-2 4 4-2 2 M3 22h18',
  'face-swap':'M4 8V4h4 M16 4h4v4 M4 16v4h4 M20 16v4h-4 M8 10v1 M16 10v1 M8 15q4 4 8 0',
  canvas:'M3 3l5 17 4-7 7-4z M17 2v5m-2.5-2.5h5M19 14v6m-3-3h6'
}

export function ImageMenu() {
  const ui=useCopy()
  const [expanded,setExpanded]=useState(false)
  const firstExtra=useRef<HTMLAnchorElement>(null)
  const t=translator(useLanguage())
  return <>
    <div className="image-modes">
      <Link prefetch href="/image#prompt"><img src="/studies/chrome.webp" alt="" /><strong>{ui("Create Image")}</strong></Link>
      <Link prefetch href="/image/edit"><img src="/studies/portrait.webp" alt="" /><strong>{ui("Edit Image")}</strong></Link>
    </div>
    <div className="image-menu-columns">
      <section aria-labelledby="image-features-title">
        <h2 id="image-features-title">{ui("Features")}</h2>
        <ul className="image-features" style={{listStyle:'none',padding:0,margin:0}}>{imageFeatures.map(tool =>
          <li key={tool.id}><Link href={imageToolUrl(tool.id)} prefetch={tool.id!=='canvas'}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[tool.id]} /></svg>{ui(tool.name)}
          </Link></li>)}</ul>
      </section>
      <section aria-labelledby="image-models-title">
        <h2 id="image-models-title">{ui("Models")}</h2>
        <ul id="image-model-shortcuts" className="image-features image-shortcuts">
          {(expanded?allModels:shortcuts).map((id,index)=><li key={id}><a
            ref={index===shortcuts.length?firstExtra:undefined} href={'/image/edit?model='+id}>
            <ModelMark id={id}/>{studioImageModels.find(entry=>entry.id===id)!.name}
          </a></li>)}
        </ul>
        {allModels.length>shortcuts.length&&<button type="button" className="image-model-more"
          aria-expanded={expanded} aria-controls="image-model-shortcuts" onClick={event=>{
            setExpanded(!expanded)
            if(!expanded&&event.detail===0)requestAnimationFrame(()=>firstExtra.current?.focus())
          }}>
          {t(expanded?'Less':'More')}
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>}
      </section>
    </div>
  </>
}
