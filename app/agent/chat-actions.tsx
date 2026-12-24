'use client'
import { useCopy } from '../i18n'

import { useState } from 'react'
import { VideoIcon } from '../video/video-media'
import { ChatDialog } from '../models/playground-dialogs'
import { ToolMenu } from './tool-menu'

export type ChatFlags = {pinned?:boolean; unread?:boolean; archived?:boolean}
export type ChatAction = 'pin'|'rename'|'copy'|'share'|'unread'|'fork'|'archive'|'delete'
export type ChatTarget = ChatFlags & {id:string;title:string}

export function ChatActions({chat,act,move}:{
  chat:ChatTarget;act:(action:ChatAction)=>void;move:()=>void
}) {
  const ui=useCopy()
  return <ToolMenu title={'Chat options for '+chat.title} label="" icon="more" variant="library">{close=>{
    function run(action:ChatAction) {close();act(action)}
    return <>
      {!chat.archived && <button role="menuitem" onClick={()=>run('pin')}><VideoIcon name="pin"/>{chat.pinned?ui("Unpin chat"):ui("Pin chat")}</button>}
      <button role="menuitem" onClick={()=>run('rename')}><VideoIcon name="prompt"/>{ui("Rename")}</button>
      <button role="menuitem" onClick={()=>run('share')}><VideoIcon name="share"/>{ui("Share")}</button>
      <button role="menuitem" onClick={()=>run('copy')}><VideoIcon name="copy"/>{ui("Copy chat")}</button>
      <hr/>
      {!chat.archived && <>
        <button role="menuitem" onClick={()=>run('unread')}><VideoIcon name="eye"/>{chat.unread?ui("Mark as read"):ui("Mark as unread")}</button>
        <button role="menuitem" onClick={()=>{close();move()}}><VideoIcon name="folder"/>{ui("Move to project")}<VideoIcon name="arrow"/></button>
      </>}
      <button role="menuitem" onClick={()=>run('fork')}><VideoIcon name="fork"/>{ui("Create a fork")}</button>
      <hr/>
      <button role="menuitem" onClick={()=>run('archive')}><VideoIcon name="archive"/>{chat.archived?ui("Unarchive"):ui("Archive")}</button>
      <button role="menuitem" className="rg-danger" onClick={()=>run('delete')}><VideoIcon name="trash"/>{ui("Delete")}</button>
    </>
  }}</ToolMenu>
}

export type ChatModal = {id:string;action:'rename'|'delete'|'share'}

export function ChatActionDialog({action,title,text,close,confirm}:{
  action:ChatModal['action'];title:string;text:string;close:()=>void;confirm:(value:string)=>void
}) {
  const ui=useCopy()
  const [name,setName]=useState(title.slice(0,120))
  const [status,setStatus]=useState('')
  if(action==='share') return <ChatDialog title={ui("Share chat")} close={close}>
    <div className="rg-settings">
      <p>{ui("Review the text before sharing. Attachments are excluded.")}</p>
      <textarea className="rg-transcript" readOnly aria-label={ui("Chat text")} value={text} onFocus={event=>event.target.select()}/>
      {status && <p role="status">{status}</p>}
      <footer>
        <a download="chat.txt" href={'data:text/plain;charset=utf-8,'+encodeURIComponent(text)}><VideoIcon name="download"/>{ui("Save text")}</a>
        <button className="pg-solid" onClick={async()=>{
          try {await navigator.clipboard.writeText(text);setStatus('Copied')}
          catch {setStatus('Select the text above to copy it manually.')}
        }}>{ui("Copy text")}</button>
      </footer>
    </div>
  </ChatDialog>
  const deleting=action==='delete'
  return <ChatDialog title={deleting?ui("Delete chat"):ui("Rename chat")} close={close}>
    <form className="rg-settings" onSubmit={event=>{event.preventDefault();if(deleting||name.trim())confirm(name.trim())}}>
      {deleting ? <p>{ui("Remove “")}{title}{ui("” and its draft from this session? This can’t be undone.")}</p> :
        <label>{ui("Chat name")}<input autoFocus required maxLength={120} value={name} onFocus={event=>event.target.select()} onChange={event=>setName(event.target.value)}/></label>}
      <footer><button type="button" onClick={close}>{ui("Cancel")}</button>
        <button className={deleting?'rg-delete':'pg-solid'} disabled={!deleting&&!name.trim()}>{deleting?ui("Delete chat"):ui("Save")}</button>
      </footer>
    </form>
  </ChatDialog>
}
