import { Label, useCopy } from '../i18n'
import { useRef, useState } from 'react'
import { creationModels, isCreationModel, type CreationModelId } from '../../lib/studio-image-models'
import type { GalleryItem } from '../gallery'
import { ReferenceIcon } from './reference-icon'
import { ModelMark } from './model-mark'
import { GalleryDateFilter, matchesPeriod, periodLabel, type Period } from './gallery-date-filter'

const sources = { mine:'My renders', api:'API', examples:'Examples' } as const
export type GalleryFilters = {
  source?: keyof typeof sources
  models?: (CreationModelId|'archived')[]
  period?: Period
  favorites?: boolean
  downloaded?: boolean
}

export function filterChips(filters: GalleryFilters, archivedLabel:string) {
  const models = filters.models ?? []
  return [
    {key:'source', label:filters.source && sources[filters.source]},
    {key:'models', label:models.length > 1 ? models.length + ' models' : models[0]==='archived' ? archivedLabel : creationModels.find(m => m.id === models[0])?.name},
    {key:'period', label:filters.period && periodLabel(filters.period)},
    {key:'favorites', label:filters.favorites && 'Favorites'},
    {key:'downloaded', label:filters.downloaded && 'Downloaded'}
  ] as const
}

export function filterGallery(items: GalleryItem[], filters: GalleryFilters, favorites: Set<string>, downloads: Set<string>) {
  const today = new Date()
  return items.filter(({id,receipt}) => {
    if (filters.source === 'mine' && receipt?.quote.api) return false
    if (filters.source === 'api' && !receipt?.quote.api) return false
    if (filters.models?.length && (!receipt || !filters.models.includes(isCreationModel(receipt.quote.modelId) ? receipt.quote.modelId : 'archived'))) return false
    if (!matchesPeriod(filters.period,receipt?.createdAt,today)) return false
    return (!filters.favorites || favorites.has(id)) && (!filters.downloaded || downloads.has(id))
  })
}

const paths = {
  api:'m8 7-5 5 5 5m8-10 5 5-5 5m-3-15-2 20',
  examples:'M3 4h18v16H3z M3 16l5-5 4 4 3-3 6 6 M16 8h.1',
  model:'m10 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2z M19 2v5m-2.5-2.5h5',
  period:'M3 6h18v15H3z M3 10h18 M7 3v5m10-5v5',
  downloaded:'M12 3v12m-5-5 5 5 5-5 M4 17v4h16v-4'
}
function Icon({name}: {name:keyof typeof paths | 'mine' | 'favorites'}) {
  if (name === 'mine' || name === 'favorites') return <ReferenceIcon name={name === 'mine' ? 'Character' : 'Heart'} />
  return <svg viewBox="0 0 24 24" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}

export function GalleryFilterMenu({filters, change, hasArchived}: {hasArchived:boolean;filters:GalleryFilters; change:(filters:GalleryFilters, keepOpen?:boolean) => void}) {
  const [pane,setPane] = useState<'models'|'dates'>()
  const [query,setQuery] = useState('')
  const trigger = useRef<HTMLButtonElement | null>(null)
  const selected = filters.models ?? []
  const ui=useCopy()
  const choices = hasArchived ? [...creationModels,{id:'archived' as const,name:ui('Archived models')}] : creationModels
  const matches = choices.filter(m => m.name.toLowerCase().includes(query.trim().toLowerCase()))
  function back() {
    setPane(undefined)
    requestAnimationFrame(() => trigger.current?.focus())
  }
  return <div id="creation-filters" className="gallery-filter-menu" data-pane={pane} role="group" aria-label="Filter gallery"
    onKeyDown={e => { if (pane && e.key === 'Escape') { e.stopPropagation(); back() } }}>
    <div className="filter-surface filter-main">
    <fieldset><legend><Label text="Source"/></legend>
      {(Object.keys(sources) as (keyof typeof sources)[]).map(id => <button key={id} aria-pressed={filters.source === id}
        onClick={() => change({...filters,source:filters.source === id ? undefined : id})}><Icon name={id} />{sources[id]}</button>)}
    </fieldset>
    <fieldset><legend><Label text="Type"/></legend>
      {(['models','dates'] as const).map(key => <button key={key} aria-expanded={pane === key}
        onClick={e => { trigger.current=e.currentTarget; setQuery(''); setPane(pane === key ? undefined : key) }}>
        <Icon name={key === 'models' ? 'model' : 'period'} />
        {key === 'models' ? (selected.length ? 'Models (' + selected.length + ')' : 'All models') : 'Date range'}
        <span className="filter-chevron" aria-hidden="true" />
      </button>)}
    </fieldset>
    <fieldset><legend><Label text="Activity"/></legend>
      <button aria-pressed={!!filters.favorites} onClick={() => change({...filters,favorites:!filters.favorites})}><Icon name="favorites" /><Label text="Favorites"/></button>
      <button aria-pressed={!!filters.downloaded} onClick={() => change({...filters,downloaded:!filters.downloaded})}><Icon name="downloaded" /><Label text="Downloaded"/></button>
    </fieldset>
    </div>
    {pane && <section key={pane} className="filter-flyout" aria-label={pane === 'models' ? 'Models' : 'Date range'}>
      <button className="filter-back" onClick={back}><Label text="‹ Back to filters"/></button>
      {pane === 'dates' ? <GalleryDateFilter period={filters.period} change={period => change({...filters,period},true)} /> :
        <div className="filter-surface">
          <h3><Label text="Models"/></h3>
          <label className="filter-search"><input autoFocus type="search" aria-label="Search models" placeholder="Search models"
            value={query} onChange={e => setQuery(e.target.value)} /><span className="model-search-icon" aria-hidden="true" /></label>
          <button aria-pressed={!selected.length} onClick={() => change({...filters,models:undefined},true)}><Label text="All models"/></button>
          <div className="filter-model-list">
            {matches.map(model => <label key={model.id}>{model.id==='archived' ? <Icon name="model"/> : <ModelMark id={model.id} />}{model.name}
              <input type="checkbox" checked={selected.includes(model.id)} onChange={e => change({...filters,
                models:e.target.checked ? [...selected,model.id] : selected.filter(id => id !== model.id)},true)} /></label>)}
            {!matches.length && <p role="status"><Label text="No models found."/></p>}
          </div>
        </div>}
    </section>}
  </div>
}
