'use client'
import { useCopy } from '../i18n'

import { useEffect, useRef, useState } from 'react'
import { authClient } from '../../lib/auth-client'
import { ChatDialog } from '../models/playground-dialogs'
import { VideoIcon } from '../video/video-media'
import { RegieMark } from './regie-mark'
import './memory.css'

type Point = [number, number]
type Branch = {name:string; icon:'folder'|'code'|'memory'|'heart'|'frames'; point:Point; leaves:Point[]}
const branches:Branch[] = [
  {name:'Projects', icon:'folder', point:[43,28], leaves:[[18,15],[34,4],[54,4]]},
  {name:'Instructions', icon:'code', point:[67,39], leaves:[[78,13],[83,27],[89,43]]},
  {name:'Notes', icon:'memory', point:[67,65], leaves:[[88,60],[84,71],[78,84],[67,94]]},
  {name:'Preferences', icon:'heart', point:[43,74], leaves:[[23,87],[34,96],[53,96]]},
  {name:'References', icon:'frames', point:[29,52], leaves:[[14,36],[8,52],[14,69]]},
]
type Note = {id:string; branch:string; text:string; created:number}
const position = ([x,y]:Point)=>({left:x+'%',top:y+'%'})

export function Memory({useInChat}:{useInChat:(text:string)=>void}) {
  const {data:session,isPending}=authClient.useSession()
  const user=session?.user
  return isPending ? <div className="rm-page" aria-busy="true"/> :
    <MemoryMap key={user?.id ?? 'guest'} prefix={'esquisse.regie.memory.'+(user?.id ?? 'guest')+'.'}
      initial={user?.name?.trim().slice(0,1).toUpperCase()} useInChat={useInChat}/>
}

function MemoryMap({prefix,initial,useInChat}:{prefix:string;initial?:string;useInChat:(text:string)=>void}) {
  const ui=useCopy()
  const [notes,setNotes]=useState<Note[]>([])
  const [category,setCategory]=useState('Notes')
  const [draft,setDraft]=useState('')
  const [list,setList]=useState('')
  const [notice,setNotice]=useState('')
  const input=useRef<HTMLTextAreaElement>(null)
  const file=useRef<HTMLInputElement>(null)

  useEffect(()=>{
    function refresh() {
      try {
        const found:Note[]=[]
        for(const key of Object.keys(localStorage)) {
          if(!key.startsWith(prefix)) continue
          const note=JSON.parse(localStorage.getItem(key) || 'null')
          if(note && typeof note.text==='string' && branches.some(b=>b.name===note.branch)) found.push(note)
        }
        setNotes(found.sort((a,b)=>b.created-a.created))
      } catch {setNotice('Unable to read memories from this browser.')}
    }
    refresh()
    window.addEventListener('storage',refresh)
    return ()=>window.removeEventListener('storage',refresh)
  },[prefix])

  function compose(branch:string) {
    setCategory(branch)
    setList('')
    setNotice('')
    requestAnimationFrame(()=>input.current?.focus())
  }
  function remember() {
    if(!draft.trim()) return
    const note:Note={id:crypto.randomUUID(),created:Date.now(),branch:category,text:draft.trim()}
    try {localStorage.setItem(prefix+note.id,JSON.stringify(note))}
    catch {setNotice('Unable to save this memory. Your draft is still here.');return}
    setNotes(current=>[note,...current])
    setDraft('')
    input.current?.blur()
    setNotice('Saved to '+category)
  }
  async function importFile(selected?:File) {
    if(!selected) return
    if(!/\.(txt|md)$/i.test(selected.name) || selected.size>65536) {
      setNotice('Choose a TXT or Markdown file up to 64 KB.')
      return
    }
    try {
      const text=(await selected.text()).trim()
      if(!text) {setNotice('That file is empty.');return}
      setDraft(current=>[current.trimEnd(),text].filter(Boolean).join('\n\n'))
      compose(category)
    } catch {setNotice('The file could not be read.')}
  }
  return <div className="rm-page">
    <button className="rm-import" onClick={()=>file.current?.click()}><VideoIcon name="download"/>{ui("Import")}</button>
    <input type="file" ref={file} hidden accept=".txt,.md" aria-label={ui("Import memory file")}
      onChange={event=>{void importFile(event.target.files?.[0]);event.target.value=''}}/>
    <div className="rm-stage">
      <header><h1>Régie memory</h1><p>{ui("Remember details from your chats")}</p></header>
      <div className="rm-map" role="group" aria-label={ui("Memory map")}>
        <svg className="rm-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {branches.map(({name,point:[x,y],leaves})=><g key={name}>
            <line x1="50" y1="52" x2={x} y2={y}/>
            {leaves.map(([lx,ly])=><line key={lx+','+ly} x1={x} y1={y} x2={lx} y2={ly}/>)}
          </g>)}
        </svg>
        <div className="rm-avatar" style={position([50,52])} aria-label={ui("Your memory")}>{initial || <RegieMark/>}</div>
        {branches.map(branch=>{
          const items=notes.filter(note=>note.branch===branch.name)
          return <div className="rm-branch" key={branch.name}>
            <button className="rm-node" style={position(branch.point)} aria-label={branch.name} onClick={()=>setList(branch.name)}>
              <VideoIcon name={branch.icon}/><span>{branch.name}</span>
            </button>
            {branch.leaves.map((point,index)=>{
              const note=items[index]
              return <button key={index} className={'rm-leaf'+(note?' rm-filled':'')} style={position(point)}
                aria-label={note?note.text:'Add memory to '+branch.name} title={note?.text}
                onClick={()=>note?setList(branch.name):compose(branch.name)}>
                {note?<span>{note.text}</span>:<><b>+</b><small>{ui("Add memory")}</small></>}
              </button>
            })}
          </div>
        })}
      </div>
    </div>
    <div className="rm-dock">
      {notice && <small role="status">{notice}</small>}
      <form onSubmit={event=>{event.preventDefault();remember()}}>
        <textarea ref={input} aria-label={ui("Memory note")} rows={1} placeholder={ui("Remember that:")} value={draft}
          onChange={event=>setDraft(event.target.value)} onKeyDown={event=>{
            if(event.key==='Escape') event.currentTarget.blur()
            if(event.key==='Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              remember()
            }
          }}/>
        <div className="rm-actions">
          <button type="button" aria-label={ui("Attach text file")} onClick={()=>file.current?.click()}><VideoIcon name="plus"/></button>
          {draft.trim() && <button className="rm-save" type="submit">{ui("Save")}</button>}
        </div>
      </form>
    </div>
    {list && <ChatDialog title={list} close={()=>setList('')}>
      <div className="rm-list">
        {notes.some(n=>n.branch===list)?notes.filter(n=>n.branch===list).map(n=><article key={n.id}><p>{n.text}</p>
          <button onClick={()=>useInChat(n.text)}>{ui("Use in chat")}</button></article>):<p>{ui("No memories here yet.")}</p>}
        <button onClick={()=>compose(list)}><VideoIcon name="plus"/>{ui("Add memory")}</button>
      </div>
    </ChatDialog>}
  </div>
}
