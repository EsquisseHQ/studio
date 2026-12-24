'use client'
import { useCopy } from '../i18n'

import {useEffect,useRef,useState} from 'react'
import {VideoIcon} from '../video/video-media'
import {BattleIcon} from './battle'

type SearchItem = {id:string;title:string;mode:'agent'|'classic'|'battle';messages:string[]}
const fold=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()

function highlight(text:string,query:string){
  if(!query)return text
  const index=fold(text).indexOf(query)
  if(index<0)return text
  return <>{text.slice(0,index)}<mark>{text.slice(index,index+query.length)}</mark>{text.slice(index+query.length)}</>
}

function findChat(chat:SearchItem,query:string){
  if(!chat.title.trim())return []
  if(!query||fold(chat.title).includes(query))return [{...chat,excerpt:''}]
  for(const message of chat.messages){
    const index=fold(message).indexOf(query)
    if(index>=0)return [{...chat,excerpt:(index>28?'…':'')+message.slice(Math.max(index-28,0),index+query.length+70)}]
  }
  return []
}

export function ChatSearch({chats,active,select,close}:{
  chats:SearchItem[];active:string;select:(id?:string)=>void;close:()=>void
}){
  const ui=useCopy()
  const dialog=useRef<HTMLDialogElement>(null)
  const [query,setQuery]=useState('')
  const [cursor,setCursor]=useState(0)
  const term=fold(query.trim())
  const matches=chats.flatMap(chat=>findChat(chat,term))
  const selected=Math.min(cursor,matches.length)
  useEffect(()=>{
    const modal=dialog.current!
    modal.showModal()
    modal.querySelector('input')?.focus()
    return ()=>modal.close()
  },[])
  useEffect(()=>{
    dialog.current?.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'})
  },[selected,query])

  return <dialog className="pg-chat-search" aria-label={ui("Conversations")} ref={dialog} onCancel={close}
    onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div>
      <header>
        <VideoIcon name="search"/>
        <input role="combobox" aria-label={ui("Search conversations")} placeholder={ui("Search conversations…")} autoComplete="off"
          aria-expanded="true" aria-controls="pg-chat-list" aria-activedescendant={'pg-result-'+selected}
          value={query} onChange={e=>{
            const value=e.target.value
            setQuery(value);setCursor(value.trim()?1:0)
          }} onKeyDown={e=>{
            if(e.nativeEvent.isComposing)return
            if(e.key==='ArrowDown'||e.key==='ArrowUp'){
              e.preventDefault()
              const count=matches.length+1
              setCursor((selected+(e.key==='ArrowDown'?1:-1)+count)%count)
            }
            if(e.key==='Enter'){e.preventDefault();select(matches[selected-1]?.id)}
          }}/>
        <button aria-label={ui("Close dialog")} onClick={close}><VideoIcon name="close"/></button>
      </header>
      <div id="pg-chat-list" role="listbox" aria-label={ui("Conversation results")}>
        <div role="option" aria-selected={selected===0} id="pg-result-0">
          <button onClick={()=>select()}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 18H9l-5 3 1-5a8 8 0 0 1-2-5 8.5 8.5 0 0 1 17 0m-2 3v8m-4-4h8"/>
            </svg>{ui("New conversation")}
          </button>
        </div>
        {matches.map(({id,title,mode,excerpt},index)=>
          <div role="option" key={id} id={'pg-result-'+(index+1)} aria-selected={selected===index+1}>
            <button aria-current={id===active?'page':undefined} onClick={()=>select(id)}>
              {mode==='battle'?<BattleIcon/>:<VideoIcon name={mode==='agent'?'agent':'chatBubble'}/>}
              <span><strong>{highlight(title,term)}</strong>{excerpt&&<small>{highlight(excerpt,term)}</small>}</span>
            </button>
          </div>)}
      </div>
      {term&&!matches.length&&<p role="status">{ui("No conversations found.")}</p>}
    </div>
  </dialog>
}
