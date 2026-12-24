'use client'
import { useCopy } from '../i18n'

import { useEffect, useMemo, useState } from 'react'
import { mcpPlugins } from '../../lib/mcp-directory'
import type { HermesPlugin } from '../../lib/hermes-plugins'
import { ChatDialog } from '../models/playground-dialogs'
import { VideoIcon } from '../video/video-media'
import { GalleryControls } from './gallery-controls'
import './skills.css'
import './plugins.css'

type Plugin = {
  id:string; name:string; detail:string; category:string; source:'Esquisse'|'Hermes'
  image?:string; hermes?:HermesPlugin
}
const artwork = {
  photoshop: {image:'portrait',category:'Image'},
  'after-effects': {image:'wave',category:'Video'},
  blender: {image:'chrome',category:'3D'},
  premiere: {image:'concrete',category:'Video'},
  resolve: {image:'coupe',category:'Video'},
  figma: {image:'iris',category:'Design'}
}
const local:Plugin[] = mcpPlugins.map(plugin=>({...plugin,...artwork[plugin.id],source:'Esquisse'}))
const picks = new Map([
  ['elevenlabs-music',['ElevenLabs Music','Turn a description or your own lyrics into a song.']],
  ['fish-audio',['Fish Audio','Give your agent a voice and let it listen in multiple languages.']],
  ['hermes-video-editor',['Video Editor','Cut and edit your own footage locally with FFmpeg.']],
  ['spotify',['Spotify','Search songs, control playback and manage your queue.']],
  ['hermes-design-studio',['Hermes Design Studio','Edit images with non-destructive shaders in Hermes Desktop.']],
  ['imagegen',['Image Studio','Generate and edit images from references in Hermes Desktop.']],
  ['blender',['Blender','Connect Hermes to the official Blender Lab MCP server.']]
])
const sortIcons = {Relevance:'grid','A–Z':'list','Z–A':'list'} as const
const storageKey = 'esquisse.regie.saved-plugins.v1'
const pageSize = 12

function combine(entries:HermesPlugin[]):Plugin[] {
  const remote = new Map<string,Plugin>()
  for(const entry of entries) {
    const pick = picks.get(entry.name)
    remote.set(entry.name,{
      id:'hermes:'+entry.name, source:'Hermes', hermes:entry,
      name:pick?.[0] ?? entry.name, detail:pick?.[1] ?? entry.description,
      category:entry.name==='elevenlabs-music'?'Music':entry.category,
      image:entry.name==='elevenlabs-music'?'wave':undefined
    })
  }
  const mixed:Plugin[] = []
  let index = 0
  for(const name of picks.keys()) {
    const plugin = remote.get(name)
    if(!plugin) continue
    mixed.push(plugin)
    remote.delete(name)
    if(index<local.length) mixed.push(local[index++])
  }
  return [...mixed,...local.slice(index),...remote.values()]
}

function readSaved():string[] {
  const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
  return Array.isArray(saved) ? saved.filter(id=>typeof id==='string') : []
}

const icons = new Map([
  ['photoshop','adobe-photoshop'],['after-effects','adobe-after-effects'],['premiere','adobe-premiere'],
  ['figma','figma'],['blender','blender'],['hermes:blender','blender']
])
const glyphs = {
  Voice:'mic', Video:'film', Desktop:'website', Models:'agent', Web:'web', Memory:'book',
  Automation:'workflow', 'hermes:spotify':'audio','hermes:elevenlabs-music':'audio',
  'hermes:hermes-video-editor':'film','hermes:hermes-design-studio':'palette','hermes:imagegen':'photo'
} as const
function PluginIcon({plugin}:{plugin:Plugin}) {
  const icon = icons.get(plugin.id)
  const key = Object.hasOwn(glyphs,plugin.id) ? plugin.id : plugin.category
  return icon ? <img src={'/connector-icons/'+icon+'.svg'} alt=""/> :
    <VideoIcon name={glyphs[key as keyof typeof glyphs] ?? 'puzzle'}/>
}

export function PluginGallery({mine,changeTab}:{mine:boolean; changeTab:(mine:boolean)=>void}) {
  const ui=useCopy()
  const [query,setQuery] = useState('')
  const [category,setCategory] = useState('')
  const [sort,setSort] = useState('Relevance')
  const [source,setSource] = useState('All')
  const [limit,setLimit] = useState(pageSize)
  const [detail,setDetail] = useState<Plugin|null>(null)
  const [saved,setSaved] = useState<string[]>([])
  const [error,setError] = useState(false)
  const [catalog,setCatalog] = useState<Plugin[]>(local)
  const [status,setStatus] = useState<'loading'|'ready'|'stale'|'offline'>('loading')

  useEffect(()=>{
    const controller = new AbortController()
    fetch('/api/plugins/hermes',{signal:controller.signal}).then(async response=>{
      if(!response.ok) throw new Error('Unavailable')
      const data = await response.json()
      setCatalog(combine(data.entries))
      setStatus(data.stale?'stale':'ready')
    }).catch(()=>{if(!controller.signal.aborted) setStatus('offline')})
    return ()=>controller.abort()
  },[])

  useEffect(()=>{
    function refresh() {
      try { setSaved(readSaved()); setError(false) }
      catch { setError(true) }
    }
    refresh()
    window.addEventListener('storage',refresh)
    return ()=>window.removeEventListener('storage',refresh)
  },[])

  function toggleSaved(id:string) {
    try {
      const current = readSaved()
      const next = current.includes(id) ? current.filter(item=>item!==id) : [...current,id]
      localStorage.setItem(storageKey,JSON.stringify(next))
      setSaved(next)
      setError(false)
      setDetail(null)
    } catch { setError(true) }
  }

  const categories = useMemo(()=>[...new Set(catalog.map(plugin=>plugin.category))].sort(),[catalog])
  const needle = query.trim().toLowerCase()
  const browsing = !mine && !needle && !category && sort==='Relevance' && source==='All'
  const featured = browsing ? ['photoshop','hermes:elevenlabs-music','blender'].map(id=>
    catalog.find(plugin=>plugin.id===id) ?? local.find(plugin=>plugin.id==='after-effects')!
  ) : []
  const results = catalog.filter(plugin=>{
    if(mine ? !saved.includes(plugin.id) : (category && plugin.category!==category) || (source!=='All' && plugin.source!==source)) return false
    if(featured.includes(plugin)) return false
    return !needle || [plugin.name,plugin.id,plugin.detail,plugin.category,plugin.source,plugin.hermes?.maintainer,plugin.hermes?.description]
      .join(' ').toLowerCase().includes(needle)
  })
  if(sort!=='Relevance') results.sort((a,b)=>a.name.localeCompare(b.name,'en')*(sort==='A–Z'?1:-1))
  const unavailable = <p role="alert">{ui("Couldn’t access saved plugins on this device.")}</p>

  return <div className="skill-gallery plugin-gallery">
    <h1 className="sr-only">{ui("Plugins")}</h1>
    <GalleryControls kind="plugins" mine={mine} changeTab={next=>{setSource('All');setLimit(pageSize);changeTab(next)}} categories={categories}
      category={category} setCategory={value=>{setLimit(pageSize);setCategory(value)}} sortIcons={sortIcons}
      sort={sort} setSort={value=>{setLimit(pageSize);setSort(value)}} query={query} setQuery={value=>{setLimit(pageSize);setQuery(value)}}/>
    <div className="sk-body">
      {error && !detail && unavailable}
      {browsing && <section>
        <div className="sk-heading"><h2><VideoIcon name="puzzle"/>{ui("Featured plugins")}</h2></div>
        <div className="sk-showcase">{featured.map(plugin=>
          <button key={plugin.id} className="sk-card" onClick={()=>setDetail(plugin)}>
            <img src={'/studies/'+plugin.image+'.webp'} alt=""/>
            <strong>{plugin.name}</strong><span className="sk-summary">{plugin.detail}</span>
            <span className="sk-tags">
              <span><PluginIcon plugin={plugin}/>{plugin.source}</span>
              <span>{plugin.category}</span>
              {!plugin.hermes && <span>{ui("Preview")}</span>}
              {saved.includes(plugin.id) && <span><VideoIcon name="check"/>{ui("Saved")}</span>}
            </span>
          </button>)}</div>
      </section>}
      <section>
        <div className="sk-heading">
          <h2><VideoIcon name="grid"/>{mine?ui("Saved plugins"):ui("Marketplace")}</h2>
          {!mine && <div className="plugin-sources" role="group" aria-label={ui("Plugin source")}>
            {['All','Esquisse','Hermes'].map(name=><button key={name} aria-pressed={name===source}
              onClick={()=>{setSource(name);setLimit(pageSize)}}>{name}</button>)}
          </div>}
        </div>
        {status==='loading' && <p role="status">{ui("Loading Hermes plugins…")}</p>}
        {status==='offline' && <p role="status">{ui("Hermes is unavailable. Only Esquisse previews are available.")}</p>}
        {status==='stale' && <p role="status">{ui("Showing the last available Hermes catalog.")}</p>}
        {results.length>0 ? <div className="sk-grid">{results.slice(0,limit).map(plugin=>
          <button key={plugin.id} className="sk-mini" data-source={plugin.source} onClick={()=>setDetail(plugin)}>
            <span className="sk-mini-icon"><PluginIcon plugin={plugin}/></span>
            <strong>{plugin.name}</strong><span className="sk-summary">{plugin.detail}</span>
            <span className="sk-foot"><span>{plugin.source}{!plugin.hermes && ' · Preview'}</span>
              {saved.includes(plugin.id) && <span aria-label={ui("Saved")}><VideoIcon name="check"/></span>}
              <span>{plugin.category}</span></span>
          </button>)}</div> : status!=='loading' && (mine && !needle && !saved.length ? <>
            <p>{ui("Save a plugin from Explore to find it here on this device.")}</p>
            <button className="sk-create" onClick={()=>changeTab(false)}>{ui("Explore plugins")}</button>
          </> : <p role="status">{ui("No matching plugins.")}</p>)}
        {results.length>limit && <button className="plugin-more" onClick={()=>setLimit(limit+pageSize)}>{ui("Show more")}</button>}
      </section>
    </div>
    {detail && <ChatDialog title={detail.name} close={()=>setDetail(null)}>
      {detail.image && <img className="sk-detail-art" src={'/studies/'+detail.image+'.webp'} alt=""/>}
      <p className="sk-instructions">{detail.hermes?.description ?? detail.detail}</p>
      {detail.hermes ? <p className="plugin-meta">{['Hermes',detail.hermes.tier,detail.hermes.maintainer].filter(Boolean).join(' · ')}</p>
        : <p>{ui("This Esquisse plugin is planned. You can save the preview on this device.")}</p>}
      {error && unavailable}
      <footer className="plugin-actions">
        {detail.hermes && <a href={'https://hermes-agent.nousresearch.com/marketplace/'+encodeURIComponent(detail.hermes.name)}
          target="_blank" rel="noopener noreferrer">{ui("View on Hermes")} <VideoIcon name="open"/></a>}
        <button className="pg-solid" onClick={()=>toggleSaved(detail.id)}>{saved.includes(detail.id)?ui("Remove from my plugins"):ui("Save to my plugins")}</button>
      </footer>
    </ChatDialog>}
  </div>
}
