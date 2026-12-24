'use client'
import { useCopy } from '../i18n'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { VideoIcon } from '../video/video-media'
import { ChatDialog } from './playground-dialogs'
import { AccountIcon } from '../account-icon'
import { ToolMenu } from '../agent/tool-menu'
import { ChatActions, type ChatTarget, type ChatAction } from '../agent/chat-actions'

type Discussion = ChatTarget & {folderId?: string}
type Folder = { id: string; name: string }
export type ProjectActions = {
  pinned:string[]; saved:string[]; act:(name:string,action:'pin'|'settings'|'delete')=>void
  chatAction:(id:string,action:ChatAction)=>void
}

function LibraryIcon({expanded, discussion=false}:{expanded:boolean; discussion?:boolean}) {
  const shape=discussion
    ? 'M6 4h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-6 3v-3a3 3 0 0 1-2-3V7a3 3 0 0 1 3-3Z'
    : 'M3 18V6a2 2 0 0 1 2-2h4l2.5 2.5H18a2 2 0 0 1 2 2V11'
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {discussion ? <>
      <path d={shape} fill={expanded?'currentColor':'none'}/>
      {expanded && <path d="M7 9h10m-10 4h6" stroke="var(--bg)" strokeWidth="2"/>}
    </> : expanded ? <>
      <path d={shape}/>
      <path d="M3 18 6 11.6A2 2 0 0 1 7.8 10.5H22l-2.7 7.8A2.5 2.5 0 0 1 17 20H5a2 2 0 0 1-2-2Z" fill="currentColor"/>
    </> : <path d={shape+'v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z'}/>}
  </svg>
}

function LibrarySection({label, pinned, setPinned, create, options, children}:{
  label:'Folders'|'Discussions'|'Projects'|'Chats'; pinned:boolean; setPinned:(value:boolean)=>void; create:()=>void; options?:ReactNode; children:ReactNode
}) {
  const [preview, setPreview] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const expanded = pinned || preview
  const discussion=label==='Discussions'||label==='Chats'
  const action={Folders:'New folder',Discussions:'New discussion',Projects:'New project',Chats:'New chat'}[label]

  function endPreview() {
    window.clearTimeout(timer.current)
    setPreview(false)
  }

  return <div onPointerEnter={event => {
    if (label!=='Projects' && label!=='Chats' && !pinned && event.pointerType === 'mouse') {
      timer.current = window.setTimeout(() => setPreview(true), 120)
    }
  }} onPointerLeave={endPreview} onPointerCancel={endPreview}>
    <div className="pg-library-head" data-section={label}>
      <button aria-expanded={expanded} onClick={() => { endPreview(); setPinned(!pinned) }}>
        <LibraryIcon expanded={expanded} discussion={discussion}/><span>{label}</span>
      </button>
      {options}
      {(expanded || label==='Projects' || label==='Chats') && <button className="pg-library-tool" aria-label={action} title={action}
        onClick={() => { setPinned(true); create() }}><VideoIcon name={label==='Projects'||label==='Chats'?'prompt':'plus'}/></button>}
    </div>
    {expanded && <div onFocus={() => setPinned(true)}>{children}</div>}
  </div>
}

export function PlaygroundLibrary({ discussions, active, open, move, onNew, projects }: {
  projects?:ProjectActions & {names:string[]; create:()=>void; browse:()=>void; newChat:(project:string)=>void; sampleProject?:string}
  onNew: () => void
  discussions: Discussion[]
  active: string
  open: (id: string) => void
  move: (id: string, folderId?: string) => void
}) {
  const ui=useCopy()
  const [localFolders, setFolders] = useState<Folder[]>([])
  const folders = projects ? projects.names.map(name=>({id:name,name})) : localFolders
  const collection=projects?'Chats':'Discussions'
  const moveLabel=projects?'Move chat':'Move discussion'
  const [creating, setCreating] = useState(false)
  const folderInput = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [destinationFor, setDestinationFor] = useState<Discussion | null>(null)
  const [foldersOpen, setFoldersOpen] = useState(true)
  const [chatsOpen, setChatsOpen] = useState(true)
  const [opened, setExpanded] = useState<string[]>()
  const expanded=opened ?? (projects?.sampleProject?[projects.sampleProject]:[])
  const archived=discussions.filter(chat=>chat.archived)
  const visible=discussions.filter(chat=>!chat.archived).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned))

  function rows(items: Discussion[]) {
    return items.map(chat => <div key={chat.id} className="pg-library-row" data-chat={projects?'true':undefined}>
      <button className="pg-entry" aria-current={chat.id === active ? 'page' : undefined} title={chat.title} onClick={() => open(chat.id)}
        aria-description={chat.unread ? 'Unread' : undefined}
        onContextMenu={projects?event=>{
          event.preventDefault()
          event.currentTarget.parentElement?.querySelector<HTMLButtonElement>('.pg-library-tool')?.click()
        }:undefined}>
        {projects ? <svg className="regie-bubble" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 4h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-5l-6 3v-3a4 4 0 0 1-3-4V8a4 4 0 0 1 4-4Z"/>
          <path d="M8 9h8m-8 4h5"/>
        </svg> : <VideoIcon name="chatBubble"/>}<span>{chat.title}</span>
        {chat.pinned && <VideoIcon name="pin"/>}
        {chat.unread && <i className="rg-unread" aria-hidden="true"/>}
      </button>
      {projects ? <ChatActions chat={chat} act={action=>projects.chatAction(chat.id,action)} move={()=>setDestinationFor(chat)}/> :
        folders.length > 0 && <button className="pg-library-tool" aria-label={'Move ' + chat.title} title={moveLabel} onClick={() => setDestinationFor(chat)}><VideoIcon name="folder"/></button>}
    </div>)
  }

  function place(folderId?: string) {
    if (!destinationFor) return
    move(destinationFor.id, folderId)
    if (folderId) {
      setFoldersOpen(true)
      if(!expanded.includes(folderId)) setExpanded([...expanded,folderId])
    } else setChatsOpen(true)
    setDestinationFor(null)
  }

  return <div className="pg-library">
    <LibrarySection label={projects?'Projects':'Folders'} pinned={foldersOpen} setPinned={setFoldersOpen}
      options={projects && <ToolMenu title={ui("Project options")} label="" icon="more" variant="library">{close=><>
        <button role="menuitem" onClick={()=>{close();projects.browse()}}><VideoIcon name="grid"/>{ui("All projects")}</button>
        <button role="menuitem" onClick={()=>{close();setFoldersOpen(true);projects.create()}}><VideoIcon name="folderPlus"/>{ui("New project")}</button>
        {folders.length>0 && <>
          <hr/>
          <button role="menuitem" onClick={()=>{close();setFoldersOpen(true);setExpanded(projects.names)}}><AccountIcon name="expand"/>{ui("Expand all")}</button>
          <button role="menuitem" onClick={()=>{close();setExpanded([])}}><AccountIcon name="shrink"/>{ui("Collapse all")}</button>
        </>}
      </>}</ToolMenu>}
      create={projects?.create ?? (()=>{if(creating)folderInput.current?.focus();else {setName('');setCreating(true)}})}>
      {creating && <form className="pg-folder-form" onSubmit={event => {
        event.preventDefault()
        if (!name.trim()) return
        const folder = {id: crypto.randomUUID(), name: name.trim()}
        setFolders(items => [...items, folder])
        setCreating(false)
      }}>
        <input ref={folderInput} aria-label={ui("Folder name")} autoFocus={foldersOpen} maxLength={80} placeholder={ui("New folder")} value={name} onChange={e => setName(e.target.value)} onKeyDown={e => {if (e.key === 'Escape') { e.stopPropagation(); setCreating(false) }}}/>
        <button aria-label={ui("Save folder")} disabled={!name.trim()}><VideoIcon name="check"/></button>
        <button type="button" aria-label={ui("Cancel new folder")} onClick={() => setCreating(false)}><VideoIcon name="close"/></button>
      </form>}
      {folders.map(folder => {
        const isOpen = expanded.includes(folder.id)
        const members = visible.filter(chat => chat.folderId === folder.id)
        return <div key={folder.id}>
          <div className="pg-library-row" data-project={projects?'true':undefined}>
            <button className="pg-folder pg-entry" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? expanded.filter(id => id !== folder.id) : [...expanded, folder.id])}>
              <LibraryIcon expanded={isOpen}/><span>{folder.name}</span>
              {projects?.pinned.includes(folder.name) && <VideoIcon name="pin"/>}
              {!projects && <small>{members.length}</small>}
            </button>
            {projects && <ToolMenu title={'Options for '+folder.name} label="" icon="more" variant="library">{close=><>
              <button role="menuitem" onClick={()=>{close();projects.act(folder.name,'pin')}}><VideoIcon name="pin"/>{projects.pinned.includes(folder.name)?ui("Unpin project"):ui("Pin project")}</button>
              <button role="menuitem" onClick={()=>{close();projects.act(folder.name,'settings')}}><AccountIcon name="settings"/>{ui("Project settings")}</button>
              <hr/>
              <button role="menuitem" onClick={()=>{close();setExpanded([...new Set([...expanded,folder.id])]);projects.newChat(folder.name)}}><VideoIcon name="prompt"/>{ui("New chat")}</button>
              {projects.saved.includes(folder.name) && <>
                <hr/>
                <button role="menuitem" className="rg-danger" onClick={()=>{close();projects.act(folder.name,'delete')}}><VideoIcon name="trash"/>{ui("Delete project")}</button>
              </>}
            </>}</ToolMenu>}
            {projects && <button className="pg-library-tool" aria-label={'New chat in '+folder.name} title={ui("New chat in project")} onClick={()=>{
              if(!isOpen) setExpanded([...expanded,folder.id])
              projects.newChat(folder.name)
            }}><VideoIcon name="prompt"/></button>}
          </div>
          {isOpen && <div className="pg-folder-entries">
            {rows(members)}
            {!members.length && <small>{projects?ui("No chats yet"):ui("No discussions yet")}</small>}
          </div>}
        </div>
      })}
    </LibrarySection>
    <LibrarySection label={collection} pinned={chatsOpen} setPinned={setChatsOpen} create={onNew}>
      {rows(visible.filter(chat => !chat.folderId))}
    </LibrarySection>
    {archived.length>0 && <details className="rg-archives">
      <summary><VideoIcon name="archive"/>{ui("Archived chats")}<VideoIcon name="arrow"/></summary>
      {rows(archived)}
    </details>}
    {destinationFor && <ChatDialog title={moveLabel} close={() => setDestinationFor(null)}>
      <div className="pg-actions"><button onClick={() => place()}><VideoIcon name="chatBubble"/>{collection}</button>
        {folders.map(folder => <button key={folder.id} onClick={() => place(folder.id)}><VideoIcon name="folder"/>{folder.name}</button>)}
      </div>
    </ChatDialog>}
  </div>
}
