import { Label } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import { GalleryDateFilter, periodLabel, type Period } from '../image/gallery-date-filter'
import { VideoIcon } from './video-media'
import { videoModels } from './video-models'
import {sampleLabel} from './shot-details'

export type HistoryFilters = {models?:string[];period?:Period;liked?:boolean;downloaded?:boolean;hideFailed?:boolean}
export type HistoryLayout = 'list'|'grid'|'masonry'
export const cardSizes = ['Small','Medium','Large','Extra large','Full width']
const modelNames = [...videoModels.map(model => model.name),sampleLabel]

type Props = {
  models?:string[]
  filters:HistoryFilters; change:(value:HistoryFilters)=>void
  layout:HistoryLayout; setLayout:(value:HistoryLayout)=>void
  size:number; setSize:(value:number)=>void
}

export function HistoryControls({filters,change,layout,setLayout,size,setSize,models=modelNames}: Props) {
  const [menu,setMenu] = useState<'Filter'|'View'>()
  const [pane,setPane] = useState<'models'|'dates'>()
  const [query,setQuery] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const parentButton = useRef<HTMLButtonElement>(null)
  const selected = filters.models ?? []
  const active = !!(selected.length || filters.period || filters.liked || filters.downloaded || filters.hideFailed)
  useEffect(() => {
    if (!menu) return
    function dismiss(event:PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setMenu(undefined)
    }
    document.addEventListener('pointerdown',dismiss)
    return () => document.removeEventListener('pointerdown',dismiss)
  },[menu])
  function back() {
    setPane(undefined)
    requestAnimationFrame(() => parentButton.current?.focus())
  }
  const matches = models.filter(name => name.toLowerCase().includes(query.trim().toLowerCase()))
  return <div ref={root} className="gallery-controls vc-history-controls" onBlur={event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenu(undefined)
  }} onKeyDown={event => {
    if (event.key !== 'Escape' || !menu) return
    if (pane) back()
    else { root.current?.querySelector<HTMLButtonElement>('[aria-expanded=true]')?.focus(); setMenu(undefined) }
  }}>
    {(['Filter','View'] as const).map(name => <button key={name} aria-expanded={menu === name} data-active={name === 'Filter' && active}
      onClick={() => {setMenu(menu === name ? undefined : name);setPane(undefined);setQuery('')}}>
      <VideoIcon name={name === 'Filter' ? 'filter' : 'grid'}/>{name}</button>)}
    {menu === 'Filter' && <div className="gallery-filter-menu" role="group" aria-label="Filter videos" data-pane={pane}>
      <div className="filter-surface filter-main">
        <fieldset><legend><Label text="Type"/></legend>
          {(['models','dates'] as const).map(key => <button key={key} aria-expanded={pane === key} onClick={event => {
            parentButton.current=event.currentTarget;setPane(pane === key ? undefined : key);setQuery('')
          }}><VideoIcon name={key === 'models' ? 'film' : 'calendar'}/>
            {key === 'models' ? (selected.length ? 'Models ('+selected.length+')' : 'All models') : filters.period ? periodLabel(filters.period) : 'Date range'}
            <span className="filter-chevron" aria-hidden="true"/></button>)}
          <button role="switch" aria-checked={!!filters.hideFailed} onClick={() => change({...filters,hideFailed:!filters.hideFailed})}>
            <VideoIcon name="hidden"/><Label text="Hide failed"/><span className="view-switch" aria-hidden="true"/></button>
        </fieldset>
        <fieldset><legend><Label text="Activity"/></legend>
          <button aria-pressed={!!filters.liked} onClick={() => change({...filters,liked:!filters.liked})}><VideoIcon name="heart"/><Label text="Liked"/></button>
          <button aria-pressed={!!filters.downloaded} onClick={() => change({...filters,downloaded:!filters.downloaded})}><VideoIcon name="download"/><Label text="Downloaded"/></button>
        </fieldset>
      </div>
      {pane && <section key={pane} className="filter-flyout" aria-label={pane === 'models' ? 'Models' : 'Date range'}>
        <button className="filter-back" onClick={back}><Label text="‹ Back to filters"/></button>
        {pane === 'dates' ? <GalleryDateFilter period={filters.period} change={period => change({...filters,period})}/> :
          <div className="filter-surface"><h3><Label text="Models"/></h3>
            <label className="filter-search"><input type="search" autoFocus aria-label="Search models" placeholder="Search models" value={query} onChange={e => setQuery(e.target.value)}/></label>
            <button aria-pressed={!selected.length} onClick={() => change({...filters,models:[]})}><Label text="All models"/></button>
            <div className="filter-model-list">{matches.map(name => <label key={name}>{name}<input type="checkbox" checked={selected.includes(name)}
              onChange={e => change({...filters,models:e.target.checked ? [...selected,name] : selected.filter(item => item !== name)})}/></label>)}
              {!matches.length && <p><Label text="No models found."/></p>}</div>
          </div>}
      </section>}
    </div>}
    {menu === 'View' && <section className="gallery-view-menu filter-surface" aria-label="Video view"><h3><Label text="Layout"/></h3>
      {(['list','grid','masonry'] as const).map(value => <button key={value} aria-pressed={layout === value} onClick={() => setLayout(value)}>
        <VideoIcon name={value}/>{value[0].toUpperCase()+value.slice(1)}</button>)}
      <div className="view-divider"><label htmlFor="vc-card-size"><Label text="Card size"/> <span>{cardSizes[size]}</span></label>
        <input id="vc-card-size" type="range" min={0} max={cardSizes.length-1} value={size} aria-valuetext={cardSizes[size]} onChange={e => setSize(e.currentTarget.valueAsNumber)}/>
      </div>
    </section>}
  </div>
}
