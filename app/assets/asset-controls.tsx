import { Label } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import { VideoIcon } from '../video/video-media'
import { AccountIcon } from '../account-icon'
import { GalleryDateFilter, periodLabel, type Period } from '../image/gallery-date-filter'
import { GalleryViewMenu, type GalleryView } from '../image/gallery-view'
import '../gallery-controls.css'

const types={'':'All types',image:'Images',video:'Video',audio:'Audio',enhanced:'Enhanced',element:'Elements'}
export type Filters = {type:keyof typeof types; models:string[]; period?:Period; liked:boolean}
export const clearFilters:Filters = {type:'',models:[],liked:false}
type Pane='types'|'models'|'dates'
type FilterProps={filters:Filters;change:(f:Filters)=>void;models:string[]}

function AssetFilters({filters,change,models}:FilterProps){
  const [pane,open]=useState<Pane>()
  const [query,search]=useState('')
  const trigger=useRef<HTMLButtonElement|null>(null)
  const selected=filters.models
  const matching=models.filter(model=>model.toLowerCase().includes(query.trim().toLowerCase()))
  function back(){
    open(undefined)
    requestAnimationFrame(()=>trigger.current?.focus())
  }
  const pages=[
    ['types',types[filters.type],<VideoIcon key="type" name="grid"/>],
    ['models',selected.length===1?selected[0]:selected.length?selected.length+' models':'All models',<AccountIcon key="model" name="sparkle"/>],
    ['dates',filters.period?periodLabel(filters.period):'Date range',<VideoIcon key="date" name="calendar"/>]
  ] as const
  return <section id="al-filters" className="gallery-filter-menu al-filter" aria-label="Asset filters" data-pane={pane}
    onKeyDown={e=>{if(pane&&e.key==='Escape'){e.preventDefault();e.stopPropagation();back()}}}>
    <div className="filter-surface filter-main">
      <fieldset><legend><Label text="Type"/></legend>
        {pages.map(([key,label,icon])=><button key={key} aria-expanded={pane===key}
          onClick={e=>{trigger.current=e.currentTarget;search('');open(pane===key?undefined:key)}}>
          {icon}<span className="al-filter-name">{label}</span><span className="filter-chevron" aria-hidden="true"/>
        </button>)}
      </fieldset>
      <fieldset><legend><Label text="Activity"/></legend>
        <button aria-pressed={filters.liked} onClick={()=>{open(undefined);change({...filters,liked:!filters.liked})}}><VideoIcon name="heart"/><Label text="Liked"/></button>
      </fieldset>
      {(filters.type||selected.length>0||filters.period||filters.liked)&&
        <button className="al-reset" onClick={()=>{open(undefined);change(clearFilters)}}><Label text="Reset filters"/></button>}
    </div>
    {pane&&<section key={pane} className="filter-flyout" aria-label={pane==='dates'?'Date range':pane==='models'?'Models':'Types'}>
      <button className="filter-back" onClick={back}><Label text="‹ Back to filters"/></button>
      {pane==='dates'?<GalleryDateFilter period={filters.period} change={period=>change({...filters,period})}/>:
        pane==='types'?<div className="filter-surface"><h3><Label text="Types"/></h3>
          {(Object.keys(types) as Filters['type'][]).map(type=><button key={type} autoFocus={type===filters.type}
            aria-pressed={filters.type===type} onClick={()=>{change({...filters,type});back()}}>{types[type]}</button>)}
        </div>:
        <div className="filter-surface">
          <h3><Label text="Models"/></h3>
          <label className="filter-search"><VideoIcon name="search"/><input type="search" autoFocus aria-label="Search models" placeholder="Search models"
            value={query} onChange={e=>search(e.target.value)}/></label>
          <button aria-pressed={!selected.length} onClick={()=>{change({...filters,models:[]});search('')}}><Label text="All models"/></button>
          <div className="filter-model-list">
            {matching.map(model=><label key={model}>{model}
              <input type="checkbox" checked={selected.includes(model)} onChange={e=>change({...filters,
                models:e.target.checked?[...selected,model]:selected.filter(m=>m!==model)})}/></label>)}
            {!matching.length&&<p role="status">{models.length?'No matching models.':'No models in this collection yet.'}</p>}
          </div>
        </div>}
    </section>}
  </section>
}

export function AssetControls({search,onSearch,filters,change,models,view,setView,fit,toggleFit}:FilterProps&{
  search:string;onSearch:(s:string)=>void;view:GalleryView;setView:(v:GalleryView)=>void;fit:boolean;toggleFit:()=>void
}) {
  const [panel,setPanel] = useState<'Filter'|'View'>()
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const active = Number(!!filters.type)+Number(!!filters.models.length)+Number(!!filters.period)+Number(filters.liked)
  useEffect(() => {
    function dismiss(e:Event) { if (!root.current?.contains(e.target as Node)) setPanel(undefined) }
    function keyboard(e:KeyboardEvent) {
      if (document.querySelector('dialog[open]')) return
      if (e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!(e.target as HTMLElement).closest('input,textarea,select,[contenteditable]')) {
        e.preventDefault();input.current?.focus()
      }
    }
    document.addEventListener('pointerdown',dismiss);document.addEventListener('focusin',dismiss);document.addEventListener('keydown',keyboard)
    return () => {document.removeEventListener('pointerdown',dismiss);document.removeEventListener('focusin',dismiss);document.removeEventListener('keydown',keyboard)}
  },[])
  return <div className="al-controls">
    <label className="al-search" title="Search by prompt, name, model or date"><VideoIcon name="search"/><input ref={input} type="search" aria-label="Search assets"
      aria-keyshortcuts="/" placeholder="Search" value={search} onChange={e=>onSearch(e.target.value)}/>{!search&&<kbd>/</kbd>}</label>
    <div className="gallery-controls" ref={root} onKeyDown={e=>{
      if(e.key==='Escape'&&panel){
        e.stopPropagation()
        root.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus()
        setPanel(undefined)
      }
    }}>
      {(['Filter','View'] as const).map(name=><button key={name} aria-label={name} aria-expanded={panel===name}
        aria-controls={panel===name?(name==='View'?'creation-view':'al-filters'):undefined}
        onClick={()=>setPanel(panel===name?undefined:name)}><VideoIcon name={name==='View'?(view.layout==='masonry'?'masonry':'grid'):'filter'}/>
        {name}{name==='Filter'&&active>0&&<b>{active}</b>}</button>)}
      {panel==='View'&&<GalleryViewMenu view={view} change={setView} fit={fit} toggleFit={toggleFit}/>}
      {panel==='Filter'&&<AssetFilters filters={filters} models={models} change={change}/>}
    </div>
  </div>
}

export function FilterSummary({filters,change,count}:{filters:Filters;change:(f:Filters)=>void;count:number}){
  const chips=[
    ...(filters.type?[{key:'type',label:types[filters.type],clear:()=>change({...filters,type:''})}]:[]),
    ...filters.models.map(model=>({key:'model-'+model,label:model,clear:()=>change({...filters,models:filters.models.filter(m=>m!==model)})})),
    ...(filters.period?[{key:'period',label:periodLabel(filters.period),clear:()=>change({...filters,period:undefined})}]:[]),
    ...(filters.liked?[{key:'liked',label:'Liked',clear:()=>change({...filters,liked:false})}]:[])
  ]
  return <div className="al-criteria">
    <span role="status">{count} {count===1?'result':'results'}</span>
    {chips.map(chip=><button key={chip.key} aria-label={'Remove '+chip.label+' filter'} onClick={chip.clear}>
      {chip.label}<VideoIcon name="close"/></button>)}
    {chips.length>1&&<button onClick={()=>change(clearFilters)}><Label text="Clear filters"/></button>}
  </div>
}
