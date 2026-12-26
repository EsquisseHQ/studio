import { Label, useCopy } from './i18n'
import { useState } from 'react'
import { models, mediaNames } from '../lib/catalog'
import { languageModels, playgroundUrl } from '../lib/language-models'
import { imageFeatures, imageToolUrl } from '../lib/image-tools'
import { studios } from '../lib/studios'
import { agentTools } from '../lib/agent-tools'
import { modelIds, speechModels } from '../lib/speech-catalog'

type Entry = { name: string; href: string; group: string; detail: string }
const modelIcons = {
  'All models': 'm12 2 2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7Z',
  Image: 'M3 4h18v16H3z M3 16l5-5 4 4 3-3 6 6 M15 8h.1',
  Video: 'M3 6h12v12H3z M15 10l6-4v12l-6-4',
  Edit: 'm4 16 11-11 4 4L8 20H4v-4z M13 7l4 4',
  Audio: 'M3 10v4 M7 6v12 M12 3v18 M17 7v10 M21 10v4',
  Language: 'M4 4h16v12H9l-5 4z M8 8h8 M8 12h5'
}
type ModelGroup = keyof typeof modelIcons
type ModelEntry = Entry & { group: Exclude<ModelGroup, 'All models'>; description: string }
const modelEntries: ModelEntry[] = [
  ...languageModels.map(m => ({name:m.name, href:playgroundUrl(m.id), group:'Language' as const, detail:m.provider + ' · Playground preview', description:'Preview a request to ' + m.provider + ' in the playground.'})),
  ...models.map(m => ({name:m.name, href:m.href, group:mediaNames[m.medium], detail:m.provider + ' · ' + m.mode, description:m.description})),
  ...modelIds.map(id => ({name:speechModels[id].name, href:'/audio?mode=speech&model='+id, group:'Audio' as const, detail:speechModels[id].family+' · Text to Speech', description:speechModels[id].detail}))
]
const create = {name:'Create Image', href:'/image#prompt', group:'Image', detail:'Generate from a prompt'}
const motion = {name:'Motion Control', href:'/video?mode=motion', group:'Video', detail:'Explore motion references'}
const speech = {name:'Text to Speech', href:'/audio?mode=speech', group:'Audio', detail:'Read a script aloud'}
const playground = {name:'Playground', href:'/models/playground', group:'Language', detail:'Preview a model request'}
const tools: Entry[] = [
  {name:'Shots',href:'/community',group:'Community',detail:'Explore images, videos and your favorites'},
  {name:'Discord',href:'/community/discord',group:'Community',detail:'Join the Esquisse Discord server'},
  {name:'Discovery',href:'/community#discovery',group:'Community',detail:'Swipe through shots'},
  {name:'Forum',href:'/community/forum',group:'Community',detail:'Discuss models and workflows'},
  {name:'Help Center', href:'/creator-hub/help-center', group:'Creator Hub', detail:'Browse guides for creators and agents'},
  {name:'Affiliate program', href:'/affiliate', group:'Account', detail:'Preview referral links and estimate commissions'},
  create, {name:'Edit Image', href:'/image/edit', group:'Image', detail:'Edit a reference image'},
  ...imageFeatures.map(t => ({name:t.name, href:imageToolUrl(t.id), group:'Image', detail:t.hint})),
  {name:'Character Swap',href:'/image/character-swap',group:'Image',detail:'Place a character into another scene.'},
  {name:'Create Video', href:'/video', group:'Video', detail:'Compose a video draft with references or frames'},
  {name:'Edit Video', href:'/video/edit', group:'Video', detail:'Trim, restyle, extend or reframe a clip'}, motion, speech,
  {name:'Video Upscale', href:'/video/upscale', group:'Video', detail:'Increase resolution and sharpen video details'},
  {name:'Video Effects', href:'/video/effects', group:'Video', detail:'Browse presets and animate characters, locations and products'},
  {name:'Voice Change', href:'/audio?mode=voice', group:'Audio', detail:'Change the voice in an audio clip or video'},
  {name:'Translate', href:'/audio?mode=translate', group:'Audio', detail:'Dub an audio clip or video in another language'},
  {name:'Sound effects', href:'/audio?mode=sfx', group:'Audio', detail:'Generate SFX from a description'},
  {name:'Music', href:'/audio?mode=music', group:'Audio', detail:'Create instrumental tracks and songs'}, playground,
  {name:'MCP', href:'/mcp', group:'Integrations', detail:'Connect your agent and prepare Studio drafts'},
  {name:'Régie', href:'/agent', group:'Agentic', detail:'Start with a creative brief'},
  ...agentTools.map(t => ({name:t.name, href:'/agent?tool=' + t.id, group:'Agentic', detail:'Planned · ' + t.detail})),
  ...studios.map(s => ({name:s.name, href:'/studios/' + s.slug, group:'Studios', detail:s.detail}))
]
const popular = [[create,'chrome'], [motion,'coupe'], [speech,'iris'], [playground,'concrete']] as const
const trending = tools.filter(t => ['/canvas','/audio?mode=voice','/studios/ads'].includes(t.href))

export function SearchIcon() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg>
}

function Results({title, entries}: {title:string; entries:Entry[]}) {
  const ui=useCopy()
  if (!entries.length) return null
  return <section><h2>{ui(title)}</h2><div className="search-rows">
    {entries.map(e => <a key={e.name+e.href} href={e.href}>
      <strong>{title==='Models'?e.name:ui(e.name)}</strong><small>{ui(e.group)} · {ui(e.detail)}</small>
    </a>)}
  </div></section>
}

const modelGroups = ['Image', 'Video', 'Edit', 'Audio', 'Language'] as const

function ModelIcon({group}: {group:ModelGroup}) {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={modelIcons[group]}/></svg>
}

function ModelBrowser({entries, group, select}: {entries:ModelEntry[]; group:ModelGroup; select:(group:ModelGroup)=>void}) {
  const ui=useCopy()
  const groups = modelGroups.map(name => ({name, models:entries.filter(m => m.group === name)}))
  const filters = [{name:'All models' as const, count:entries.length}, ...groups.map(g => ({name:g.name, count:g.models.length}))]
  const visible = groups.filter(g => g.models.length && (group === 'All models' || g.name === group))
  return <div className="search-model-browser">
    <div className="model-filters" role="group" aria-label={ui("Model type")}>
      {filters.map(f => <button key={f.name} type="button" aria-pressed={group === f.name} onClick={() => select(f.name)}>
        <ModelIcon group={f.name}/><span>{ui(f.name)}</span><small>{f.count}</small>
      </button>)}
    </div>
    <div key={group} className="search-model-list">
      {visible.map(g => <section key={g.name}><h2>{ui(g.name)} <Label text="models"/></h2>
        {g.models.map(m => <a key={m.href} href={m.href}>
          <span className="search-model-icon"><ModelIcon group={m.group}/></span>
          <span><strong>{m.name}</strong><small>{ui(m.description)}</small></span>
        </a>)}
      </section>)}
      {!visible.length && <p role="status"><Label text="No matching models in this category."/></p>}
    </div>
  </div>
}

export function StudioSearch({close}: {close:()=>void}) {
  const ui=useCopy()
  const [tab,setTab] = useState('All')
  const [query,setQuery] = useState('')
  const [group,setGroup] = useState<ModelGroup>('All models')
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  function matches(entry: Entry) {
    const text = [entry.name,entry.group,entry.detail,ui(entry.group),ui(entry.name),ui(entry.detail)].join(' ').toLowerCase()
    return words.every(word => text.includes(word))
  }
  const foundModels = tab === 'Tools' ? [] : modelEntries.filter(e => matches({...e, detail:e.detail + ' ' + e.description}))
  const foundTools = tab === 'Models' ? [] : tools.filter(matches)
  const explore = tab === 'All' && !words.length
  return <div role="search" aria-label={ui("Studio search")} className="studio-search">
    <div className="search-field"><SearchIcon />
      <input type="search" autoFocus aria-label={ui("Search models and tools")} placeholder={ui("Search models and tools")} value={query}
        onChange={e => setQuery(e.target.value)} onKeyDown={e => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing && words.length) {
            const first = e.currentTarget.closest('.studio-search')?.querySelector<HTMLAnchorElement>('.search-panel a')
            first?.click()
          }
        }} />
      <button type="button" onClick={close} aria-label={ui("Close search")}>×</button>
    </div>
    <div className="search-panel" data-model-browser={tab === 'Models'} onClick={e => { if ((e.target as Element).closest('a')) close() }}>
      <div className="studio-filters" role="group" aria-label={ui("Search category")}>
        {['All','Models','Tools'].map(t => <button key={t} type="button" aria-pressed={t === tab} onClick={() => setTab(t)}>{ui(t)}</button>)}
      </div>
      {explore ? <>
        <section><h2><Label text="Popular"/></h2><div className="image-modes search-popular">
          {popular.map(([e,art]) => <a key={e.href} href={e.href}><img src={'/studies/' + art + '.webp'} alt="" /><strong>{ui(e.name)}</strong></a>)}
        </div></section>
        <div className="search-suggestions"><Results title="Trending" entries={trending}/><Results title="Models" entries={modelEntries.slice(0,3)}/></div>
      </> : tab === 'Models' ? <ModelBrowser entries={foundModels} group={group} select={setGroup}/> : <>
        <Results title="Models" entries={foundModels}/><Results title="Tools" entries={foundTools}/>
        {!foundModels.length && !foundTools.length && <p role="status"><Label text="No results. Try another name or category."/></p>}
      </>}
    </div>
  </div>
}
