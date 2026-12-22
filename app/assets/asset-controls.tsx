import { useEffect, useRef, useState } from 'react'
import { VideoIcon } from '../video/video-media'
import { GalleryDateFilter, periodLabel, type Period } from '../image/gallery-date-filter'
import { GalleryViewMenu, type GalleryView } from '../image/gallery-view'
import '../gallery-controls.css'

export type Filters = {type:string; model:string; period?:Period; liked:boolean}
export const clearFilters:Filters = {type:'',model:'',liked:false}

export function AssetControls({search,onSearch,filters,change,models,view,setView,fit,toggleFit}:{
  search:string;onSearch:(s:string)=>void;filters:Filters;change:(f:Filters)=>void;models:string[];
  view:GalleryView;setView:(v:GalleryView)=>void;fit:boolean;toggleFit:()=>void
}) {
  const [panel,setPanel] = useState<'Filter'|'View'>()
  const [dates,setDates] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const active = Number(!!filters.type)+Number(!!filters.model)+Number(!!filters.period)+Number(filters.liked)
  useEffect(() => {
    function dismiss(e:PointerEvent) { if (!root.current?.contains(e.target as Node)) setPanel(undefined) }
    function keyboard(e:KeyboardEvent) {
      if (document.querySelector('dialog[open]')) return
      if (e.key==='Escape' && panel) {
        root.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus()
        setPanel(undefined)
      }
      if (e.key==='/' && !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) {e.preventDefault();input.current?.focus()}
    }
    document.addEventListener('pointerdown',dismiss);document.addEventListener('keydown',keyboard)
    return () => {document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',keyboard)}
  },[panel])
  return <div className="al-controls" ref={root}>
    <label className="al-search"><VideoIcon name="search"/><input ref={input} type="search" aria-label="Search assets"
      placeholder="Search" value={search} onChange={e=>onSearch(e.target.value)}/><kbd>/</kbd></label>
    <div className="gallery-controls">
      {(['Filter','View'] as const).map(name=><button key={name} aria-expanded={panel===name}
        onClick={()=>{setPanel(panel===name?undefined:name);setDates(false)}}><VideoIcon name={name==='View'?'grid':'filter'}/>
        {name}{name==='Filter' && active>0 && <b>{active}</b>}</button>)}
      {panel==='View' && <GalleryViewMenu view={view} change={setView} fit={fit} toggleFit={toggleFit}/>}
      {panel==='Filter' && <section className="gallery-filter-menu al-filter" aria-label="Asset filters">
        <div className="filter-surface filter-main">
          <label>Type<select value={filters.type} onChange={e=>change({...filters,type:e.target.value})}><option value="">All types</option>
            <option value="image">Images</option><option value="video">Video</option><option value="audio">Audio</option></select></label>
          <label>Model<select value={filters.model} onChange={e=>change({...filters,model:e.target.value})}><option value="">All models</option>
            {models.map(m=><option key={m}>{m}</option>)}</select></label>
          <button aria-expanded={dates} onClick={()=>setDates(!dates)}><VideoIcon name="calendar"/>{filters.period?periodLabel(filters.period):'Date range'}</button>
          {dates && <GalleryDateFilter period={filters.period} change={period=>change({...filters,period})}/>}
          <button aria-pressed={filters.liked} onClick={()=>change({...filters,liked:!filters.liked})}><VideoIcon name="heart"/>Liked</button>
          {active>0 && <button onClick={()=>change(clearFilters)}>Reset filters</button>}
        </div></section>}
    </div>
  </div>
}
