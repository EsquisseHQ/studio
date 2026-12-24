'use client'
import { useCopy } from '../i18n'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { catalogModels, languageModels } from '../../lib/language-models'
import type { Receipt } from '../../lib/types'
import { FilePreview, VideoIcon } from '../video/video-media'

const legacyOptions = languageModels.map(family => ({
  ...family, icon: catalogModels.find(m => m.provider === family.provider)!.icon
}))
export const modelOptions = [
  {id:'auto', name:'Automatic', provider:'Esquisse', icon:''},
  ...catalogModels, ...legacyOptions
]
export function modelById(id?: string) {
  return modelOptions.find(m => m.id === id) ?? modelOptions[0]
}

export function ChatDialog({title, close, children}: {title:string; close:()=>void; children:ReactNode}) {
  const ui=useCopy()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} className="pg-dialog" aria-label={title} onCancel={close}
    onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div><header><h2>{title}</h2><button aria-label={ui("Close dialog")} onClick={close}><VideoIcon name="close"/></button></header>{children}</div>
  </dialog>
}

export type ChatAsset = {id:string; name:string; file?:File; image?:string}

export function AttachmentPicker({uploads, addUploads, current, apply, close}: {
  uploads:ChatAsset[]; addUploads:(items:ChatAsset[])=>void; current:ChatAsset[];
  apply:(items:ChatAsset[])=>void; close:()=>void
}) {
  const ui=useCopy()
  const [tab,setTab] = useState<'uploads'|'renders'>('uploads')
  const [selection,setSelection] = useState(current)
  const [renders,setRenders] = useState<ChatAsset[]>([])
  const [notice,setNotice] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  function importFiles(field:HTMLInputElement) {
    const items = Array.from(field.files ?? []).map(file=>({id:crypto.randomUUID(),file,name:file.name}))
    if (!items.length) return
    addUploads(items)
    setSelection(previous=>[...previous,...items])
    setTab('uploads')
    field.value=''
  }
  useEffect(()=>{
    if (tab !== 'renders') return
    const controller = new AbortController()
    setNotice(ui("Loading renders…"))
    fetch('/api/studio/gallery',{signal:controller.signal,cache:'no-store'}).then(async response=>{
      if (!response.ok) throw Error(response.status === 401 ? 'Sign in to browse your saved renders.' : 'Your renders could not be loaded.')
      const rows:Receipt[] = await response.json()
      if (controller.signal.aborted) return
      setRenders(rows.map(r=>({id:r.id,name:r.prompt,image:'/api/studio/image?id='+encodeURIComponent(r.id)})))
      setNotice(rows.length ? '' : 'No saved renders yet.')
    }).catch(error=>{ if (!controller.signal.aborted) setNotice(error.message) })
    return ()=>controller.abort()
  },[tab])
  return <ChatDialog title={ui("Attach to chat")} close={close}>
    <div className="pg-attach-toolbar">
      <div className="pg-asset-tabs" role="group" aria-label={ui("Attachment source")}>
        <button aria-pressed={tab==='uploads'} onClick={()=>setTab('uploads')}>{ui("Uploads")}</button>
        <button aria-pressed={tab==='renders'} onClick={()=>setTab('renders')}>{ui("Generations")}</button>
      </div>
      <div className="pg-attach-tools">
        <button aria-label={ui("Take a photo")} title={ui("Take a photo")} onClick={()=>camera.current?.click()}><VideoIcon name="stillCamera"/></button>
        <button onClick={()=>input.current?.click()}><VideoIcon name="upload"/>{ui("Import")}</button>
      </div>
    </div>
    <input ref={input} hidden type="file" multiple aria-label={ui("Import attachments")} accept="image/*,.pdf,.md,.txt,.csv" onChange={e=>importFiles(e.currentTarget)}/>
    <input ref={camera} hidden type="file" capture="environment" accept="image/*" aria-label={ui("Camera image")} onChange={e=>importFiles(e.currentTarget)}/>
    <div className="pg-assets">{(tab === 'uploads' ? uploads : renders).map(a=><button key={a.id} aria-pressed={selection.some(item=>item.id===a.id)}
      onClick={()=>setSelection(s=>s.some(item=>item.id===a.id) ? s.filter(item=>item.id!==a.id) : [...s,a])}>
      {a.image ? <img src={a.image} alt=""/> : a.file?.type.startsWith('image/') ? <FilePreview file={a.file}/> : <VideoIcon name="book"/>}
      <span>{a.name}</span></button>)}</div>
    {tab==='uploads' && !uploads.length && <div className="pg-asset-empty">
      <VideoIcon name="upload"/><strong>{ui("No uploads yet")}</strong>
      <button className="pg-attach-primary" onClick={()=>input.current?.click()}><VideoIcon name="upload"/>{ui("Import")}</button>
    </div>}
    {tab==='renders' && notice && <div className="pg-asset-empty" role="status"><VideoIcon name="photo"/><strong>{notice}</strong></div>}
    <footer><button onClick={close}>{ui("Cancel")}</button><button className="pg-attach-primary" disabled={!selection.length && !current.length} onClick={()=>apply(selection)}>{ui("Attach (")}{selection.length})</button></footer>
  </ChatDialog>
}
