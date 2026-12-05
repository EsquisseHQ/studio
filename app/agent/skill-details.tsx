'use client'

import { useId, useState } from 'react'
import { ChatDialog } from '../models/playground-dialogs'
import { VideoIcon } from '../video/video-media'
import type { Skill } from './skill-library'
import './skill-details.css'

type Props = {skill:Skill; close:()=>void; start:(example?:string)=>void}

function CopyLink({skill}:{skill:Skill}) {
  const [copied,setCopied]=useState(false)
  const [fallback,setFallback]=useState('')
  async function copy() {
    const url=new URL('/agent?view=skills&tab=my',window.location.origin)
    url.hash='skill='+encodeURIComponent(skill.id)
    try { await navigator.clipboard.writeText(url.href); setCopied(true) }
    catch { setFallback(url.href) }
  }
  return <><button type="button" className="sd-button" onClick={copy}><VideoIcon name={copied?'check':'link'}/>{copied?'Link copied':'Copy link'}</button>
    {fallback && <input aria-label="Skill link" className="pg-search" readOnly value={fallback} onFocus={e=>e.target.select()} autoFocus/>}</>
}

const panes={Instructions:'auto',Memory:'memory',References:'folder'} as const
type Pane=keyof typeof panes

export function EmployeeDetails({skill,close,start,uses}:{uses:number}&Props) {
  const [pane,setPane]=useState<Pane>('Instructions')
  return <ChatDialog title={skill.name} close={close}>
    <div className="sd-employee">
      <span className="sd-badge" aria-hidden="true"><VideoIcon name="agent"/></span>
      <div className="sd-overview"><p>{skill.instruction}</p><div className="sd-actions">
        <details className="sd-manage" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open=false}}
          onKeyDown={e=>{if(e.key==='Escape' && e.currentTarget.open){e.preventDefault();e.stopPropagation();e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus()}}}>
          <summary className="sd-button">Manage <VideoIcon name="arrow"/></summary><div><CopyLink skill={skill}/></div>
        </details>
        <button type="button" className="sk-create" onClick={()=>start()}><VideoIcon name="auto"/>Try in chat</button>
      </div></div>
      <div className="sd-workspace">
        <section className="sd-document" aria-label={pane}><h3>{pane}</h3>
          <div className="sd-paper" key={pane} tabIndex={0}>
            {pane==='Instructions' && <><h4>{skill.name}</h4><p>{skill.instruction}</p>
              {skill.guide?.map(([heading,text])=><section key={heading}><h5>{heading}</h5><p>{text}</p></section>)}</>}
            {pane==='Memory' && <div className="sd-empty"><div className="sd-orbit" aria-hidden="true">
              {[0,60,120].map(angle=><i key={angle} style={{transform:`rotate(${angle}deg)`}}/>)}<b><VideoIcon name="memory"/></b>
            </div><strong>Employee memory</strong><p>No saved memories yet.</p></div>}
            {pane==='References' && <div className="sd-empty"><VideoIcon name="folder"/><strong>Reference files</strong><p>No references attached.</p></div>}
          </div>
        </section>
        <nav className="sd-nav" aria-label="Employee details">
          {(Object.keys(panes) as Pane[]).map(item=><div key={item}>{item==='References' && <small>Files</small>}
            <button type="button" aria-pressed={pane===item} onClick={()=>setPane(item)}><VideoIcon name={panes[item]}/>{item}{item==='References' && <span>0</span>}</button></div>)}
        </nav>
        <dl className="sd-meta"><div><dt>Author</dt><dd>Esquisse</dd></div><div><dt>Chat uses</dt><dd>{uses}</dd></div>
          <div><dt>Last update</dt><dd>—</dd></div><div><dt>Date created</dt><dd>—</dd></div></dl>
      </div>
    </div>
  </ChatDialog>
}

export function PreinstalledDetails({skill,close,start}:Props) {
  const [expanded,setExpanded]=useState(false)
  const [help,setHelp]=useState(false)
  const [handoff,setHandoff]=useState(false)
  const examples=useId()
  return <ChatDialog title={skill.name} close={close}>
    <div className="sd-installed">
      <span className="sd-badge" aria-hidden="true"><VideoIcon name="book"/></span>
      <p className="sd-description">{skill.instruction}</p>
      <div className="sd-byline">by Esquisse <span>·</span><button aria-expanded={help} onClick={()=>setHelp(!help)}>How to use?</button></div>
      {help && <p className="sd-help">Choose an example or start with the skill instructions. Add your brief in the chat before sending.</p>}
      <h3>Try with an example</h3>
      <div className="sd-stage"><div className="sd-examples" id={examples}>
        {expanded ? skill.examples?.map(example=><button type="button" key={example} title={example} onClick={()=>start(example)}>
          <small>/{skill.id}</small><span>{example}</span><VideoIcon name="arrow"/></button>) :
        <button type="button" aria-expanded={false} aria-controls={examples} onClick={()=>setExpanded(true)}>
          <small>/{skill.id}</small><span>Start this skill in chat</span><VideoIcon name="arrow"/></button>}
      </div></div>
      <footer><CopyLink skill={skill}/><button type="button" className="sd-button sd-claude" onClick={()=>setHandoff(!handoff)} aria-expanded={handoff}>Try in Claude</button>
        <button type="button" className="sk-create" onClick={()=>start()}><VideoIcon name="auto"/>Try in chat</button></footer>
      {handoff && <div className="sd-handoff"><label>Copy these instructions into Claude<textarea readOnly value={skill.instruction} onFocus={e=>e.target.select()}/></label>
        <a href="https://claude.ai/new" target="_blank" rel="noreferrer">Open Claude <VideoIcon name="arrow"/></a></div>}
    </div>
  </ChatDialog>
}
