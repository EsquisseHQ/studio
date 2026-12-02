'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { catalogModels } from '../../lib/language-models'
import { VideoIcon } from '../video/video-media'
import { ChatDialog, modelById } from './playground-dialogs'
import { ModelPriceHint } from './model-rates'

const preferenceKey = 'esquisse.playground.agentModels'
const featured = new Set(['claude-fable-5-2', 'gpt-6-2-astra', 'gemini-4-neon', 'kimi-k3-1-pro', 'deepseek-v4-1-flash-1017'])
const defaults = catalogModels.filter(m => featured.has(m.slug)).map(m => m.id)

function ModelIcon({icon}:{icon:string}) {
  return <span className="pg-model-icon">{icon ? <img src={'/model-creators/'+icon} alt=""/> : <VideoIcon name="agent"/>}</span>
}

export function AgentModelMenu({agent, selected, comparing, choose}:{agent:boolean; selected:string; comparing:boolean; choose:(id:string)=>void}) {
  const [enabled, setEnabled] = useState<string[]>(defaults)
  const [managing, setManaging] = useState(false)
  const [query, setQuery] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const id = useId()
  const picked = modelById(selected)
  const quickModels = [modelById('auto'), ...catalogModels.filter(m=>enabled.includes(m.id))]
  const matches = catalogModels.filter(m=>(m.name+' '+m.provider).toLowerCase().includes(query.trim().toLowerCase()))

  useEffect(()=>{
    try {
      const saved = JSON.parse(localStorage.getItem(preferenceKey) ?? 'null')
      if (Array.isArray(saved)) setEnabled(catalogModels.filter(m=>saved.includes(m.id)).map(m=>m.id))
    } catch { /* Use the initial selection when storage is unavailable. */ }
  },[])

  function toggle(modelId:string) {
    const next = enabled.includes(modelId) ? enabled.filter(id=>id!==modelId) : [...enabled,modelId]
    setEnabled(next)
    try { localStorage.setItem(preferenceKey, JSON.stringify(next)) } catch { /* The choices still apply to this page. */ }
  }
  function positionMenu() {
    if (!trigger.current || !menu.current) return
    const box = trigger.current.getBoundingClientRect()
    const style = menu.current.style
    const below = window.innerHeight - box.bottom - 12
    const above = box.top - 12
    const upwards = below < Math.min(350, quickModels.length*48+48) && above > below
    style.left = Math.max(8, Math.min(box.left, window.innerWidth - menu.current.offsetWidth - 8))+'px'
    style.top = upwards ? 'auto' : box.bottom+5+'px'
    style.bottom = upwards ? window.innerHeight-box.top+5+'px' : 'auto'
    style.maxHeight = Math.max(72,upwards ? above : below)+'px'
  }
  function closeManager() {
    setManaging(false)
    requestAnimationFrame(()=>{trigger.current?.focus(); menu.current?.showPopover()})
  }
  return <>
    <button ref={trigger} type="button" className="pg-choose" popoverTarget={id} aria-label={'Model: '+picked.name}>
      {picked.icon ? <img src={'/model-creators/'+picked.icon} alt=""/> : <VideoIcon name={agent?'agent':'chatBubble'}/>}
      <span>{selected==='auto' && agent?'Agent':picked.name}{comparing && ' + 1'}</span>
    </button>
    <div id={id} ref={menu} popover="auto" className="pg-agent-menu" aria-label="Text models" onToggle={event=>{
      if(event.newState==='open') positionMenu()
    }}>
      <div className="pg-quick-list">{quickModels.map(model=>
        <div className="pg-priced-model" key={model.id}><button type="button" aria-pressed={model.id===selected} onClick={()=>{
          choose(model.id);menu.current?.hidePopover();trigger.current?.focus()
        }}>
          <span className="pg-selection-mark" aria-hidden="true">{model.id===selected && <VideoIcon name="check"/>}</span>
          <ModelIcon icon={model.icon}/><span><strong>{model.id==='auto'?'Auto':model.name}</strong>
          <small>{model.id==='auto'?'Automatic model selection':model.provider}</small></span>
        </button><ModelPriceHint model={model}/></div>
      )}</div>
      <div className="pg-model-menu-footer">
        <button className="pg-more-models" type="button" aria-haspopup="dialog" onClick={()=>{menu.current?.hidePopover();setQuery('');setManaging(true)}}>
          More models
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
        </button>
      </div>
    </div>
    {managing && createPortal(<ChatDialog title="More models" close={closeManager}>
      <div className="pg-model-search"><VideoIcon name="search"/><input className="pg-search" autoFocus aria-label="Search models" placeholder="Search models or providers…" value={query} onChange={e=>setQuery(e.target.value)}/></div>
      <p className="pg-model-help">Choose which models appear in your model menu.</p>
      <div className="pg-models pg-managed-models">{matches.map(model=>
        <div className="pg-priced-model" key={model.id}><button type="button" role="switch" aria-checked={enabled.includes(model.id)} aria-label={model.name} onClick={()=>toggle(model.id)}>
          <i aria-hidden="true"/><ModelIcon icon={model.icon}/><span><strong>{model.name}</strong><small>{model.provider}</small></span>
        </button><ModelPriceHint model={model}/></div>
      )}{!matches.length && <p>No matching models.</p>}</div>
    </ChatDialog>,document.body)}
  </>
}
