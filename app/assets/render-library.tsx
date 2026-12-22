'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { authClient } from '../../lib/auth-client'
import { VideoIcon } from '../video/video-media'
import { dayKey, matchesPeriod } from '../image/gallery-date-filter'
import { defaultView, readGalleryView, type GalleryView } from '../image/gallery-view'
import { importImage, saveImages } from '../image/reference-library'
import { saveTake } from '../audio/speech-takes'
import { AssetControls, clearFilters } from './asset-controls'
import { AssetTile, LibraryDialog, Media, downloadName } from './asset-gallery'
import { collectAssets, libraryPreferences, type AssetState, type LibraryAsset, type Project } from './library-data'
import { storeMedia, type MediaType } from './media-store'

const entries = [
  ['all','My renders','box'],['projects','Projects','folder'],['favourites','Favourites','heart'],
  ['elements','Elements','references'],['trash','Trash','trash'],['image','Images','photo'],
  ['video','Video','camera'],['audio','Audio','audio'],['enhanced','Enhanced','auto']
] as const
type Section = typeof entries[number][0]
type Location = {section:Section;project:string}
const initial:Location = {section:'all',project:''}
function readLocation():Location {
  const query = new URLSearchParams(location.search)
  return {section:entries.find(([id])=>id===query.get('section'))?.[0]??'all',project:query.get('project')??''}
}
export function RenderLibrary() {
  const {data,isPending,error} = authClient.useSession()
  if(isPending) return <main aria-label="My renders" aria-busy="true"/>
  if(error && error.status!==503) return <main role="alert">Could not load your session. Refresh to try again.</main>
  const owner=data?.user.id??null
  return <Library key={owner??'guest'} owner={owner}/>
}

function Library({owner}:{owner:string|null}) {
  const [place,setPlace] = useState(initial)
  const [items,setItems] = useState<LibraryAsset[]>([])
  const [states,setStates] = useState<Record<string,AssetState>>({})
  const [projects,setProjects] = useState<Project[]>([])
  const [version,refresh] = useState(0)
  const [loaded,setLoaded] = useState(false)
  const [error,setError] = useState('')
  const [search,setSearch] = useState('')
  const [filters,setFilters] = useState(clearFilters)
  const [view,setView] = useState<GalleryView>({...defaultView,split:true})
  const [fit,setFit] = useState(false)
  const [selected,setSelected] = useState<string[]>([])
  const [preview,setPreview] = useState<string>()
  const [projectTargets,setProjectTargets] = useState<string[]>()
  const [projectName,setProjectName] = useState('')
  const [renaming,setRenaming] = useState<Project>()
  const [copied,setCopied] = useState(false)
  const [busy,setBusy] = useState(false)
  const upload = useRef<HTMLInputElement>(null)
  const prefix='esquisse.renders.'+(owner??'guest')+'.'
  const viewKey=prefix+'view'
  useEffect(()=>{
    function syncLocation(){setPlace(readLocation());setSelected([]);setSearch('');setFilters(clearFilters);setPreview(undefined)}
    syncLocation()
    setFit(localStorage.getItem(prefix+'fit')==='true')
    if(localStorage.getItem(viewKey)) setView(readGalleryView(viewKey))
    function syncMetadata(){const prefs=libraryPreferences(owner);setStates(prefs.states);setProjects(prefs.projects)}
    syncMetadata()
    function onStorage(e:StorageEvent){if(!e.key || e.key.startsWith(prefix)) syncMetadata();if(!e.key || e.key.startsWith('esquisse.gallery.v1.')) refresh(n=>n+1)}
    window.addEventListener('popstate',syncLocation);window.addEventListener('storage',onStorage)
    return ()=>{window.removeEventListener('popstate',syncLocation);window.removeEventListener('storage',onStorage)}
  },[owner,prefix,viewKey])
  useEffect(()=>{
    let active=true
    const urls:string[]=[]
    collectAssets(owner,blob=>{const url=URL.createObjectURL(blob);urls.push(url);return url})
      .then(rows=>{if(active){setItems(rows);setLoaded(true)}else urls.forEach(url=>URL.revokeObjectURL(url))})
      .catch(()=>{if(active){setError('Could not load the library. Refresh to try again.');setLoaded(true)}})
    return ()=>{active=false;urls.forEach(url=>URL.revokeObjectURL(url))}
  },[owner,version])
  const {section,project}=place
  const currentProject=projects.find(p=>p.id===project)
  const projectList=section==='projects' && !project
  const title=section==='projects' && project ? currentProject?.name??'Project' : entries.find(e=>e[0]===section)![1]
  function navigate(section:Section,project=''){
    const params=new URLSearchParams()
    if(section!=='all') params.set('section',section)
    if(project) params.set('project',project)
    history.pushState(null,'','/assets'+(params.size?'?'+params:''))
    setPlace({section,project});setSelected([]);setFilters(clearFilters);setSearch('')
  }
  function includes(item:LibraryAsset,section:Section) {
    const state=states[item.id]
    if(section==='trash') return !!state?.trash
    if(state?.trash) return false
    switch(section) {
      case 'all':return true
      case 'projects':return !!state?.projects?.includes(project)
      case 'favourites':return state?.favorite??!!item.favorite
      case 'enhanced':return item.enhanced
      case 'elements':return item.element
      default:return item.type===section
    }
  }
  const visible=items.filter(item=>includes(item,section) && (item.name+' '+item.model).toLowerCase().includes(search.trim().toLowerCase())
    && (!filters.type || filters.type===item.type) && (!filters.model || filters.model===item.model)
    && (!filters.liked || includes(item,'favourites')) && matchesPeriod(filters.period,item.date,new Date()))
  const groups=new Map<string,LibraryAsset[]>()
  for(const item of visible){
    const day=view.split?dayKey(new Date(item.date)):'all'
    if(!groups.has(day)) groups.set(day,[])
    groups.get(day)!.push(item)
  }
  function update(ids:string[],change:(prev:AssetState)=>AssetState) {
    const next={...states}
    for(const id of ids){
      const key=prefix+'item.'+id
      const row=change(JSON.parse(localStorage.getItem(key)??'{}'))
      localStorage.setItem(key,JSON.stringify(row));next[id]=row
    }
    setStates(next)
  }
  function toggle(ids:string[]) {
    setSelected(current=>ids.every(id=>current.includes(id))?current.filter(id=>!ids.includes(id)):[...new Set([...current,...ids])])
  }
  function trash(ids:string[]) {
    update(ids,state=>({...state,trash:section!=='trash'}));setSelected([])
  }
  async function favorite(item:LibraryAsset){
    const favorite=!includes(item,'favourites')
    try {
      let reference=item.reference
      if(item.receipt && !reference && favorite) {
        const response=await fetch(item.src)
        if(!response.ok) throw Error()
        reference={...await importImage(await response.blob(),item.name),id:item.id,origin:'render'}
      }
      if(reference) await saveImages([{...reference,favorite}],owner)
      if(item.take) await saveTake({...item.take,liked:favorite},owner)
      if(reference || item.take) {
        setItems(rows=>rows.map(row=>row.id===item.id?{...row,favorite,reference}:row))
      } else update([item.id],state=>({...state,favorite}))
    } catch {setError('Could not update this favourite. Please try again.')}
  }
  async function importFiles(files:File[]){
    if(!files.length)return
    setBusy(true);setError('')
    try {
      const records=files.map(file=>{
        const type=file.type.split('/')[0] as MediaType
        if(!['image','video','audio'].includes(type)) throw Error('Choose an image, video or audio file.')
        return {id:crypto.randomUUID(),date:new Date().toISOString(),type,name:file.name,blob:file}
      })
      await storeMedia(owner,records)
      if(currentProject) update(records.map(r=>r.id),s=>({...s,projects:[currentProject.id]}))
      else navigate('all')
      refresh(n=>n+1)
    }catch(err){setError(err instanceof Error?err.message:'Import failed.')}finally{setBusy(false)}
  }
  function openProjects(ids:string[]){setProjectName('');setProjectTargets(ids)}
  function addToProject(id:string){
    if(projectTargets?.length) update(projectTargets,state=>({...state,projects:[...new Set([...(state.projects??[]),id])]}))
    else navigate('projects',id)
    setProjectTargets(undefined);setSelected([])
  }
  function createProject(){
    const name=projectName.trim()
    if(!name)return
    const p={id:crypto.randomUUID(),name}
    localStorage.setItem(prefix+'project.'+p.id,JSON.stringify(p))
    setProjects(current=>[...current,p].sort((a,b)=>a.name.localeCompare(b.name)));addToProject(p.id)
  }
  const active=items.find(item=>item.id===preview)
  const activeIndex=visible.findIndex(item=>item.id===preview)
  function showPreview(id:string){setCopied(false);setPreview(id)}
  const matchingProjects=projects.filter(p=>p.name.toLowerCase().includes(search.toLowerCase().trim()))
  const filtered=!!(search || filters.type || filters.model || filters.period || filters.liked)
  const models=[...new Set(items.filter(item=>includes(item,section)).map(item=>item.model))].sort()
  return <main className="asset-library">
    <aside className="al-rail" aria-label="Render library navigation">{entries.map(([id,label,icon],i)=>{
      const count=id==='projects'?projects.length:items.filter(item=>includes(item,id)).length
      return <div key={id}>{i===5 && <small>Tools</small>}<button aria-current={section===id?'page':undefined} onClick={()=>navigate(id)}>
        <i><VideoIcon name={icon}/></i><span>{label}</span>{count>0 && <b>{count>999?'999+':count}</b>}</button></div>
    })}</aside>
    <section className="al-content" aria-label="Library content">
      <header className="al-toolbar"><div>{section==='projects' && project && <button className="al-back" onClick={()=>navigate('projects')}>‹ Projects</button>}<h1>{title}</h1></div>
        {projectList?<div className="al-controls"><label className="al-search"><VideoIcon name="search"/><input type="search" aria-label="Search projects" placeholder="Search projects" value={search} onChange={e=>setSearch(e.target.value)}/></label>
          <button onClick={()=>openProjects([])}><VideoIcon name="folderPlus"/>New project</button></div>:
        <AssetControls search={search} onSearch={s=>{setSearch(s);setSelected([])}} filters={filters} models={models} fit={fit}
          toggleFit={()=>{localStorage.setItem(prefix+'fit',String(!fit));setFit(!fit)}}
          change={f=>{setFilters(f);setSelected([])}} view={view} setView={v=>{setView(v);localStorage.setItem(viewKey,JSON.stringify(v))}}/>}</header>
      {error && <p role="alert" className="al-error">{error}<button onClick={()=>{setError('');refresh(n=>n+1)}}>Retry</button></p>}
      {!loaded?<div className="al-empty" role="status">Loading renders…</div>:projectList && matchingProjects.length?
        <div className="al-projects">{matchingProjects.map(p=>{
          const members=items.filter(item=>!states[item.id]?.trash && states[item.id]?.projects?.includes(p.id))
          return <article key={p.id}><button onClick={()=>navigate('projects',p.id)}><div>{members.some(item=>item.type==='image')?
            <img alt="" src={members.find(item=>item.type==='image')!.src}/>:<VideoIcon name="folder"/>}</div><strong>{p.name}</strong><small>{members.length} {members.length===1?'asset':'assets'}</small></button>
            <button className="al-rename" title="Rename project" aria-label="Rename project" onClick={()=>{setRenaming(p);setProjectName(p.name)}}><VideoIcon name="prompt"/></button></article>
        })}</div>:!projectList && groups.size>0?
        <div className="al-groups" data-fit={fit} style={{'--tile-size':['96px','132px','180px','270px','100%'][view.size]} as CSSProperties}>
        {Array.from(groups,([day,rows])=><section key={day}>{view.split && <label className="al-day"><input type="checkbox" checked={rows.every(r=>selected.includes(r.id))}
          onChange={()=>toggle(rows.map(r=>r.id))}/>{new Date(rows[0].date).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</label>}
          <div className="al-grid" data-layout={view.layout}>{rows.map(item=><AssetTile key={item.id} item={item} selected={selected.includes(item.id)} toggle={()=>toggle([item.id])}
            open={()=>showPreview(item.id)} liked={!!includes(item,'favourites')} like={()=>void favorite(item)} trashed={section==='trash'} trash={()=>trash([item.id])} project={()=>openProjects([item.id])}/>)}</div>
        </section>)}</div>:
        <div className="al-empty">{section==='all' && !filtered?<div className="al-stack" aria-hidden="true">{['concrete','iris','chrome'].map(id=><img key={id} src={'/studies/'+id+'.webp'} alt=""/>)}</div>:
          <div className="al-empty-icon"><VideoIcon name={entries.find(e=>e[0]===section)![2]}/></div>}
          <h2>{filtered?'No matches':projectList?'Create your first project':currentProject?'Your project is empty':section==='all'?'Your renders will appear here':
            section==='trash'?'Trash is empty':section==='favourites'?'No favourites yet':'No '+title.toLowerCase()+' yet'}</h2>
          <p>{filtered?'Try another search or clear your filters.':projectList?'Keep related renders together.':section==='trash'?'Renders moved to trash can be restored here.':
            section==='favourites'?'Use the heart on a render to save it here.':section==='elements'?'Save a character, location or prop in Image Studio.':section==='enhanced'?'Save an edit from the image editor to see it here.':
            currentProject?'Add renders from your library or import a file.':'Create in the studio or import your own media.'}</p>
          {filtered?<button onClick={()=>{setSearch('');setFilters(clearFilters)}}>Clear search and filters</button>:projectList?<button onClick={()=>openProjects([])}>New project</button>:
            section==='enhanced'?<a href="/upscale">Open Upscale</a>:section==='elements'?<a href="/image">Open Image Studio</a>:
            !['trash','favourites'].includes(section) && <button disabled={busy} onClick={()=>upload.current?.click()}><VideoIcon name="upload"/>Import media</button>}
        </div>}
      {!projectList && groups.size>0 && section!=='trash' && <button className="al-import" disabled={busy} onClick={()=>upload.current?.click()}><VideoIcon name="upload"/>Import media</button>}
      <input ref={upload} hidden type="file" multiple accept="image/*,video/*,audio/*" aria-label="Import media files" onChange={e=>{void importFiles(Array.from(e.target.files??[]));e.target.value=''}}/>
      {selected.length>0 && <div className="al-selection" role="group" aria-label="Selected renders"><strong>{selected.length} selected</strong>
        {currentProject && <button onClick={()=>{update(selected,state=>({...state,projects:state.projects?.filter(id=>id!==project)}));setSelected([])}}>Remove from project</button>}
        {section!=='trash' && <button onClick={()=>openProjects(selected)}><VideoIcon name="folderPlus"/>Add to project</button>}
        <button onClick={()=>trash(selected)}><VideoIcon name={section==='trash'?'clock':'trash'}/>{section==='trash'?'Restore':'Move to trash'}</button>
        <button aria-label="Clear selection" onClick={()=>setSelected([])}><VideoIcon name="close"/></button></div>}
    </section>
    {active && <LibraryDialog title="Render details" close={()=>setPreview(undefined)} wide><div className="al-stage"><Media key={active.id} item={active} preview/></div>
      <footer><div><small>{active.model} · {new Date(active.date).toLocaleDateString()}</small><p>{active.name}</p></div>
        <a href={active.download} download={downloadName(active)}><VideoIcon name="download"/>Download</a></footer>
      <div className="al-detail-actions">
        {section!=='trash'&&active.type!=='audio'&&<a href={(active.type==='video'?'/video/upscale?clip=':'/upscale?media=')+encodeURIComponent(active.id)}>Upscale</a>}
        {active.receipt && <button onClick={async()=>{try{await navigator.clipboard.writeText(active.name);setCopied(true)}catch{setError('Select the prompt in the preview to copy it.')}}}>{copied?'Copied':'Copy prompt'}</button>}
        {visible.length>1 && <><button disabled={activeIndex<1} aria-label="Previous render" onClick={()=>showPreview(visible[activeIndex-1].id)}>‹</button>
        <span>{activeIndex+1} / {visible.length}</span><button disabled={activeIndex>=visible.length-1} aria-label="Next render" onClick={()=>showPreview(visible[activeIndex+1].id)}>›</button></>}
      </div></LibraryDialog>}
    {renaming && <LibraryDialog title="Rename project" close={()=>setRenaming(undefined)}><form onSubmit={e=>{
      e.preventDefault();const p={...renaming,name:projectName.trim()};if(!p.name)return
      localStorage.setItem(prefix+'project.'+p.id,JSON.stringify(p));setProjects(current=>current.map(row=>row.id===p.id?p:row).sort((a,b)=>a.name.localeCompare(b.name)));setRenaming(undefined)
    }}><label>Project name<input autoFocus maxLength={100} value={projectName} onChange={e=>setProjectName(e.target.value)}/></label>
      <button disabled={!projectName.trim()}>Save name</button></form></LibraryDialog>}
    {projectTargets && <LibraryDialog title={projectTargets.length?'Add to project':'New project'} close={()=>setProjectTargets(undefined)}>
      {projectTargets.length>0 && <div className="al-project-options">{projects.map(p=><button key={p.id} onClick={()=>addToProject(p.id)}><VideoIcon name="folder"/>{p.name}</button>)}</div>}
      <form onSubmit={e=>{e.preventDefault();createProject()}}><label>Project name<input autoFocus maxLength={100} value={projectName} onChange={e=>setProjectName(e.target.value)} placeholder="Untitled project"/></label>
        <button disabled={!projectName.trim()}>{projectTargets.length?'Create and add':'Create project'}</button></form></LibraryDialog>}
  </main>
}
