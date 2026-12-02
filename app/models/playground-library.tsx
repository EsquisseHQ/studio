'use client'

import { useState } from 'react'
import { VideoIcon } from '../video/video-media'
import { ChatDialog } from './playground-dialogs'

type Discussion = { id: string; title: string; folderId?: string }
type Folder = { id: string; name: string }

export function PlaygroundLibrary({ discussions, active, open, move, onNew }: {
  onNew: () => void
  discussions: Discussion[]
  active: string
  open: (id: string) => void
  move: (id: string, folderId?: string) => void
}) {
  const [folders, setFolders] = useState<Folder[]>([])
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [destinationFor, setDestinationFor] = useState<Discussion | null>(null)
  const [foldersOpen, setFoldersOpen] = useState(true)
  const [chatsOpen, setChatsOpen] = useState(true)
  const [expanded, setExpanded] = useState<string[]>([])

  function rows(items: Discussion[]) {
    return items.map(chat => <div key={chat.id} className="pg-library-row">
      <button className="pg-entry" aria-current={chat.id === active ? 'page' : undefined} title={chat.title} onClick={() => open(chat.id)}>
        <VideoIcon name="chatBubble"/><span>{chat.title}</span>
      </button>
      {folders.length > 0 && <button className="pg-library-tool" aria-label={'Move ' + chat.title} title="Move discussion" onClick={() => setDestinationFor(chat)}><VideoIcon name="folder"/></button>}
    </div>)
  }

  function place(folderId?: string) {
    if (!destinationFor) return
    move(destinationFor.id, folderId)
    if (folderId) {
      setFoldersOpen(true)
      setExpanded(ids => ids.includes(folderId) ? ids : [...ids, folderId])
    } else setChatsOpen(true)
    setDestinationFor(null)
  }

  return <div className="pg-library">
    <div className="pg-library-head">
      <button aria-expanded={foldersOpen} onClick={() => setFoldersOpen(!foldersOpen)}><VideoIcon name="folder"/><span>Folders</span><VideoIcon name="arrow"/></button>
      <button className="pg-library-tool" aria-label="New folder" title="New folder" onClick={() => {setName(''); setCreating(true); setFoldersOpen(true)}}><VideoIcon name="folderPlus"/></button>
    </div>
    {foldersOpen && <>
      {creating && <form className="pg-folder-form" onSubmit={event => {
        event.preventDefault()
        if (!name.trim()) return
        const folder = {id: crypto.randomUUID(), name: name.trim()}
        setFolders(items => [...items, folder])
        setCreating(false)
      }}>
        <input aria-label="Folder name" autoFocus maxLength={80} placeholder="New folder" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => {if (e.key === 'Escape') { e.stopPropagation(); setCreating(false) }}}/>
        <button aria-label="Save folder" disabled={!name.trim()}><VideoIcon name="check"/></button>
        <button type="button" aria-label="Cancel new folder" onClick={() => setCreating(false)}><VideoIcon name="close"/></button>
      </form>}
      {folders.map(folder => {
        const isOpen = expanded.includes(folder.id)
        const members = discussions.filter(chat => chat.folderId === folder.id)
        return <div key={folder.id}>
          <button className="pg-folder pg-entry" aria-expanded={isOpen} onClick={() => setExpanded(ids => isOpen ? ids.filter(id => id !== folder.id) : [...ids, folder.id])}>
            <VideoIcon name="folder"/><span>{folder.name}</span><small>{members.length}</small>
          </button>
          {isOpen && <div className="pg-folder-entries">{members.length ? rows(members) : <small>No discussions yet</small>}</div>}
        </div>
      })}
    </>}
    <div className="pg-library-head">
      <button aria-expanded={chatsOpen} onClick={() => setChatsOpen(!chatsOpen)}><VideoIcon name="chatBubble"/><span>Discussions</span><VideoIcon name="arrow"/></button>
      <button className="pg-library-tool" aria-label="New discussion" title="New discussion" onClick={onNew}><VideoIcon name="plus"/></button>
    </div>
    {chatsOpen && rows(discussions.filter(chat => !chat.folderId))}
    {destinationFor && <ChatDialog title="Move discussion" close={() => setDestinationFor(null)}>
      <div className="pg-actions"><button onClick={() => place()}><VideoIcon name="chatBubble"/>Discussions</button>
        {folders.map(folder => <button key={folder.id} onClick={() => place(folder.id)}><VideoIcon name="folder"/>{folder.name}</button>)}
      </div>
    </ChatDialog>}
  </div>
}
