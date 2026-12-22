'use client'

import { useEffect, useRef, useState } from 'react'
import { VideoIcon } from '../video/video-media'
import { topics, topicUrl } from './topics'

export function DocSearch() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query,setQuery] = useState('')
  useEffect(() => {
    function shortcut(event:KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (!dialog.current?.open) dialog.current?.showModal()
      }
    }
    window.addEventListener('keydown',shortcut)
    return () => window.removeEventListener('keydown',shortcut)
  },[])
  const matches = topics.filter(topic => [topic.title,topic.area,topic.intro,
    ...topic.sections.flatMap(section => [section.heading,section.text,section.code,...(section.table?.rows.flat() ?? [])])]
    .join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <><button className="ed-search-button" onClick={() => dialog.current?.showModal()}><VideoIcon name="search"/>Search docs <kbd>Ctrl K</kbd></button>
    <dialog ref={dialog} className="ed-search" aria-label="Search documentation" onClose={() => setQuery('')}
      onClick={e => { if (e.target === dialog.current) dialog.current.close() }}>
      <div><header><VideoIcon name="search"/><input type="search" autoFocus aria-label="Search topics" placeholder="Search documentation…" value={query} onChange={e => setQuery(e.target.value)}/>
        <button aria-label="Close search" onClick={() => dialog.current?.close()}>×</button></header>
        <nav aria-label="Search results">{matches.map(topic => <a key={topic.id} href={topicUrl(topic)}>{topic.title}<small>{topic.area}</small></a>)}
          {!matches.length && <p>No matching topics.</p>}</nav></div>
    </dialog></>
}

export function DocCode({code,language}: {code:string;language:string}) {
  const [status,setStatus] = useState('')
  async function copy() {
    try { await navigator.clipboard.writeText(code); setStatus('Copied') }
    catch { setStatus('Select and copy the example below.') }
  }
  return <div className="ed-code"><header><span>{language}</span><div><small role="status">{status}</small>
    <button onClick={copy} aria-label="Copy code">Copy</button></div></header>
    <pre tabIndex={0}><code>{code}</code></pre></div>
}
