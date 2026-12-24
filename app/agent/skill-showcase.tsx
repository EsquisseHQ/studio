'use client'
import { useCopy } from '../i18n'

import { useRef, useState } from 'react'
import { ChatDialog } from '../models/playground-dialogs'
import { VideoIcon } from '../video/video-media'
import type { Skill } from './skill-library'
import type { SkillDemo } from './skill-demos'
import './skill-showcase.css'

export type SkillLaunch = {file?:File; send?:boolean}

export function SkillShowcase({skill,demo,close,launch}:{
  skill:Skill; demo:SkillDemo; close:()=>void; launch:(skill:Skill,options:SkillLaunch)=>void
}) {
  const ui=useCopy()
  const [prompt,setPrompt]=useState(`/${skill.id}\n${skill.instruction}\nAsk for my brief and references, then show me the plan before starting.`)
  const [file,setFile]=useState<File>()
  const [notice,setNotice]=useState('')
  const [dragging,setDragging]=useState(false)
  const input=useRef<HTMLInputElement>(null)
  const editor=useRef<HTMLTextAreaElement>(null)
  function attach(selected?:File) {
    if(!selected) return
    if(!/\.(pdf|docx|fdx|txt|md)$/i.test(selected.name) || selected.size>10*1024*1024) {
      setNotice('Choose a PDF, DOCX, FDX, TXT or MD file up to 10 MB.')
      return
    }
    setFile(selected)
    setNotice('')
  }
  async function copyPrompt() {
    try { await navigator.clipboard.writeText(prompt); setNotice('Prompt copied.') }
    catch { editor.current?.select(); setNotice('Prompt selected. Copy it using your keyboard.') }
  }
  function openChat(send:boolean) {
    if(prompt.trim()) launch({...skill,instruction:prompt.trim()},{file,send})
  }
  return <ChatDialog title={skill.name} close={close}>
    <div className="sc-layout">
      <section className="sc-transcript" aria-label={ui("Example conversation")}>
        <h3><VideoIcon name="chatBubble"/>{demo.title}</h3>
        <div className="sc-scroll" tabIndex={0}><div className="sc-thread">
          <p className="sc-user"><b>/{skill.id}</b> {demo.request}</p>
          <p>{demo.question}</p><p className="sc-user">{demo.direction}</p><p>{demo.treatment}</p>
          <div className="sc-result">
            <strong><VideoIcon name="frames"/>{ui("Esquisse · Visual reference")}</strong>
            <figure><img alt={demo.title+' visual reference'} src={demo.image}/><figcaption>{demo.shot}</figcaption></figure>
          </div>
          {demo.video && <div className="sc-result"><strong><VideoIcon name="videoPlay"/>{ui("Example clip")}</strong>
            <video controls playsInline preload="metadata" poster={demo.image} src={demo.video} aria-label={demo.title+' example clip'}/>
            <a download href={demo.video}><VideoIcon name="download"/>{ui("Download clip")}</a>
          </div>}
        </div></div>
      </section>
      <aside className="sc-config" aria-label={ui("Skill setup")}>
        <div className="sc-intro"><h2>{skill.name}</h2><p>{skill.instruction}</p>
          <div className="sc-tags"><span>/{skill.id}</span>{skill.categories.map(label=><span key={label}>{label}</span>)}</div>
        </div>
        <div className="sc-setup">
          <div className="sc-compose">
            <input ref={input} hidden type="file" accept=".pdf,.docx,.fdx,.txt,.md" aria-label={ui("Script file")} onChange={e=>{attach(e.target.files?.[0]);e.target.value=''}}/>
            <div className="sc-drop" data-dragging={dragging}
              onDragOver={e=>{e.preventDefault();setDragging(true)}} onDragLeave={()=>setDragging(false)}
              onDrop={e=>{e.preventDefault();setDragging(false);attach(e.dataTransfer.files[0])}}>
              <button onClick={()=>input.current?.click()}><VideoIcon name="upload"/><strong>{file?.name ?? 'Upload your script'}</strong>
                <small>{file?ui("Choose a different file"):ui("PDF, DOCX, FDX, TXT or MD · up to 10 MB")}</small></button>
              {file && <button className="sc-remove" aria-label={ui("Remove script")} onClick={()=>{setFile(undefined);setNotice('')}}><VideoIcon name="close"/></button>}
            </div>
            <textarea aria-label={ui("Skill prompt")} ref={editor} value={prompt} onChange={e=>{setPrompt(e.target.value);setNotice('')}}/>
          </div>
          {notice && <small className="sc-notice" role="status">{notice}</small>}
          <div className="sc-launch"><button disabled={!prompt.trim()} onClick={()=>openChat(true)}><VideoIcon name="auto"/>{ui("Send to Régie")}</button>
            <details className="sd-manage" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open=false}}>
              <summary aria-label={ui("More launch options")}><VideoIcon name="arrow"/></summary><div><button disabled={!prompt.trim()} onClick={()=>openChat(false)}>{ui("Open as draft")}</button></div>
            </details>
            <button aria-label={ui("Copy prompt")} title={ui("Copy prompt")} onClick={copyPrompt}><VideoIcon name="references"/></button>
          </div>
        </div>
      </aside>
    </div>
  </ChatDialog>
}
