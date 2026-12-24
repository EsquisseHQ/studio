'use client'
import { useCopy } from '../i18n'

import { useState } from 'react'
import { ChatDialog } from '../models/playground-dialogs'
import { VideoIcon } from '../video/video-media'
import './projects.css'

const filters = ['All','Private','Shared'] as const
const icons = { All:'grid', Private:'lock', Shared:'people' } as const
const storageKey = 'esquisse.regie.projects'

export function readProjects():string[] {
  try {
    const saved:unknown = JSON.parse(localStorage.getItem(storageKey) || '[]')
    return Array.isArray(saved) ? saved.filter((name):name is string=>typeof name==='string' && !!name.trim()) : []
  } catch { return [] }
}

export function saveProject(name:string, projects:string[]) {
  const updated = [...new Set([...projects,...readProjects(),name])]
  try { localStorage.setItem(storageKey,JSON.stringify(updated)) } catch {}
  return updated
}

export function changeProjectName(previous:string,next?:string) {
  const saved=readProjects()
  if(!saved.includes(previous) || next && saved.some(item=>item!==previous && item.toLowerCase()===next.toLowerCase())) {
    throw new Error('Project list changed')
  }
  const updated=saved.flatMap(item=>item!==previous?[item]:next?[next]:[])
  localStorage.setItem(storageKey,JSON.stringify(updated))
  return updated
}

export function ProjectEditor({projects,create,close}:{
  projects:string[]; create:(name:string)=>void; close:()=>void
}) {
  const ui=useCopy()
  const [name,setName] = useState('')
  const trimmed = name.trim()
  const duplicate = projects.some(project=>project.toLowerCase()===trimmed.toLowerCase())
  return <ChatDialog title={ui("New project")} close={close}>
    <form className="regie-tool-editor" onSubmit={event=>{
      event.preventDefault()
      if(trimmed && !duplicate) create(trimmed)
    }}>
      <label htmlFor="regie-project-name">{ui("Project name")}</label>
      <input id="regie-project-name" autoFocus className="pg-search" placeholder={ui("Project name")} maxLength={80}
        value={name} onChange={event=>setName(event.target.value)}/>
      {duplicate && <small role="status">{ui("A project with this name already exists.")}</small>}
      <button className="pg-solid" disabled={!trimmed || duplicate}>{ui("Create project")}</button>
    </form>
  </ChatDialog>
}

export function Projects({projects,create,open}:{
  projects:string[]; create:()=>void; open:(project:string)=>void
}) {
  const ui=useCopy()
  const [filter,setFilter] = useState<typeof filters[number]>('All')
  const [query,setQuery] = useState('')
  const search = query.trim().toLowerCase()
  const matches = filter==='Shared' ? [] : projects.filter(name=>name.toLowerCase().includes(search))
  return <div className="regie-projects">
    <header className="rp-header"><h1>{ui("Projects")}</h1>
      <button className="rp-new" onClick={create}><VideoIcon name="plus"/>{ui("New project")}</button>
    </header>
    <div className="rp-toolbar">
      <div className="rp-filters" role="group" aria-label={ui("Project visibility")}>
        {filters.map(item=><button key={item} aria-pressed={item===filter} onClick={()=>setFilter(item)}>
          <VideoIcon name={icons[item]}/>{item}
        </button>)}
      </div>
      <label className="rp-search"><input type="search" aria-label={ui("Search projects")} placeholder={ui("Search")}
        value={query} onChange={event=>setQuery(event.target.value)}/></label>
    </div>
    <div className="rp-grid">
      {filter!=='Shared' && !search && <button className="rp-card rp-create" onClick={create}>
        <span className="rp-cover"><span className="rp-folder"><VideoIcon name="folderPlus"/></span></span>
        <span className="rp-caption"><strong>{ui("Create new project")}</strong></span>
      </button>}
      {matches.map(name=><button key={name} className="rp-card" onClick={()=>open(name)}>
        <span className="rp-cover rp-mosaic" aria-hidden="true"><i/><i/><i/></span>
        <span className="rp-caption"><strong>{name}</strong><small><VideoIcon name="lock"/>{ui("Private")}</small></span>
      </button>)}
    </div>
    {!matches.length && (search || filter==='Shared') && <p className="rp-empty" role="status">
      {search?ui("No matching projects"):ui("No shared projects")}
    </p>}
  </div>
}
