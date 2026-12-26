'use client'
import { useCopy } from '../../i18n'

import { useEffect, useRef, useState } from 'react'
import { categories, entries, providerMarks, type Category } from './explorer-data'
import { VideoIcon } from '../../video/video-media'
import { CatalogPrice, ModelCard } from './catalog-card'
import './model-explorer.css'

const categoryIcons = {'All models':'references', Image:'photo', Video:'camera', Workflow:'workflow', Audio:'audio', Models:'box'} as const
const spotlight = ['MAGI-2','esquisse-bloom','esquisse-grain','motion','esquisse-ink']
  .flatMap(id => entries.filter(item => item.id === id))
const selection = [...spotlight, ...entries.filter(item => ['Kling 4.0','canvas'].includes(item.id))]
const providers = [...new Set(entries.map(item => item.provider))].sort((a,b) => a.localeCompare(b,'en'))

function ProviderFilter({selected,toggle}: {selected:string[]; toggle:(name:string)=>void}) {
  const ui=useCopy()
  const [query,setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const visible = providers.filter(name => name.toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    <button className="provider-trigger" popoverTarget="explore-filters"><VideoIcon name="filter"/>{ui("Filter")}
      {selected.length > 0 && <span className="provider-count">{selected.length}</span>}
    </button>
    <div popover="auto" id="explore-filters" role="group" aria-label={ui("Filter by provider")}
      onToggle={event => {
        if (event.newState === 'open') input.current?.focus({preventScroll:true})
        else setQuery('')
      }}>
      <label className="provider-search"><VideoIcon name="search"/><input ref={input} type="search" aria-label={ui("Search providers")}
        placeholder={ui("Search providers…")} value={query} onChange={event => setQuery(event.target.value)}/></label>
      <div className="provider-list-scroll">{visible.map(name =>
        <label className="provider-option" key={name}>
          {providerMarks[name] ? <img src={providerMarks[name]} alt=""/> :
            <span className="provider-monogram" aria-hidden="true">{name[0]}</span>}
          <span>{name}</span><input type="checkbox" checked={selected.includes(name)} onChange={() => toggle(name)}/>
        </label>)}
        {!visible.length && <p>{ui("No matching providers")}</p>}
      </div>
    </div>
  </>
}

function Shelf({category}: {category:Category}) {
  const ui=useCopy()
  const rail = useRef<HTMLDivElement>(null)
  const [edges,setEdges] = useState({start:true,end:false})
  useEffect(() => {
    const node = rail.current!
    const sync = () => setEdges({start:node.scrollLeft < 2, end:node.scrollLeft + node.clientWidth >= node.scrollWidth - 2})
    const observer = new ResizeObserver(sync)
    observer.observe(node)
    node.addEventListener('scroll',sync)
    sync()
    return () => { observer.disconnect(); node.removeEventListener('scroll',sync) }
  },[])
  function move(direction:number) {
    const node = rail.current!
    node.scrollBy({left:direction * node.clientWidth, behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})
  }
  return <section className="explore-shelf"><header><h2>{category === 'Workflow' ? ui("Workflows") : category}</h2>
    {!(edges.start && edges.end) && <div>
      <button aria-label={'Previous ' + category + ' cards'} disabled={edges.start} onClick={() => move(-1)}>‹</button>
      <button aria-label={'Next ' + category + ' cards'} disabled={edges.end} onClick={() => move(1)}>›</button>
    </div>}</header>
    <div className="explore-strip" ref={rail}>{entries.filter(item => item.category === category).map(item =>
      <ModelCard key={item.id} item={item}/>)}</div>
  </section>
}

export function ModelExplorer() {
  const ui=useCopy()
  const [hero,setHero] = useState(spotlight[0])
  const [category,setCategory] = useState<Category|'All models'>('All models')
  const [query,setQuery] = useState('')
  const [selectedProviders,setSelectedProviders] = useState<string[]>([])
  const needle = query.trim().toLowerCase()
  const filtering = Boolean(needle || selectedProviders.length || category !== 'All models')
  const matches = entries.filter(item => (category === 'All models' || category === item.category) &&
    (!selectedProviders.length || selectedProviders.includes(item.provider)) && [item.name,item.provider,item.description].join(' ').toLowerCase().includes(needle))
  function reset() { setCategory('All models'); setQuery(''); setSelectedProviders([]) }
  return <>
    <h1 className="sr-only">{ui("Explore models")}</h1>
    <section className="explore-hero" aria-label={ui("Featured models")}>
      <img className="explore-backdrop" alt="" src={hero.art}/>
      <div className="explore-hero-body"><small>{hero.category} / {hero.provider}</small><h2>{hero.name}</h2>
        <p>{hero.description}</p><div className="explore-action"><a className="api-create" href={hero.href}>{ui("Explore model")}</a>
          <CatalogPrice item={hero}/></div></div>
      <div className="explore-thumbs" role="group" aria-label={ui("Choose featured model")}>{spotlight.map(item =>
        <button key={item.id} aria-label={'Feature ' + item.name} aria-pressed={hero.id === item.id} onClick={() => setHero(item)}>
          <img alt="" src={item.art}/></button>)}</div>
    </section>
    <div className="explore-body"><div className="explore-toolbar">
      <div className="explore-tabs" role="group" aria-label={ui("Category")}>{(['All models',...categories] as const).map(name =>
        <button key={name} aria-pressed={category === name} onClick={() => setCategory(name)}><VideoIcon name={categoryIcons[name]}/>{name === 'Workflow' ? ui("Workflows") : name}</button>)}</div>
      <div className="explore-search"><label className="explore-query"><VideoIcon name="search"/><input type="search" aria-label={ui("Search models and workflows")} placeholder={ui("Search models…")} value={query} onChange={e => setQuery(e.target.value)}/></label>
        <ProviderFilter selected={selectedProviders} toggle={name => setSelectedProviders(current =>
          current.includes(name) ? current.filter(item => item !== name) : [...current,name])}/></div>
    </div>
    {filtering && <div className="explore-results"><span role="status">{matches.length} {matches.length === 1 ? 'result' : 'results'}</span><button onClick={reset}>{ui("Clear filters")}</button></div>}
    <div className="explore-grid">{(filtering ? matches : selection).map(item => <ModelCard item={item} key={item.id}/>)}</div>
    {!filtering && categories.map(name => <Shelf key={name} category={name}/>)}
    </div>
  </>
}
