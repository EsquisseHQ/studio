import { Label } from '../i18n'
import { dayKey } from './gallery-date-filter'
import type { GalleryItem } from '../gallery'

const sizes = ['Small','Medium','Large','Extra large','Full width'] as const
export type GalleryView = {layout:'square' | 'masonry'; split:boolean; size:number}
export const defaultView: GalleryView = {layout:'square',split:false,size:2}

export function readGalleryView(key: string): GalleryView {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (saved && ['square','masonry'].includes(saved.layout) && typeof saved.split === 'boolean' &&
        Number.isInteger(saved.size) && saved.size >= 0 && saved.size < sizes.length) return saved
  } catch { /* Browser storage is optional. */ }
  return defaultView
}

export function GalleryViewMenu({view,change,fit,toggleFit}: {view:GalleryView; change:(view:GalleryView)=>void;fit?:boolean;toggleFit?:()=>void}) {
  return <section id="creation-view" aria-label="Gallery view" className="gallery-view-menu filter-surface">
    <h3><Label text="Layout"/></h3>
    {(['square','masonry'] as const).map(layout => <button key={layout} aria-pressed={layout === view.layout}
      onClick={() => change({...view,layout})}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2" y="2" width="16" height="16" rx="2"/>
        <path d={layout === 'square' ? 'M10 2v16M2 10h16' : 'M10 2v16M2 8h8m0 5h8'} /></svg>
      {layout === 'square' ? 'Square' : 'Masonry'}
    </button>)}
    <div className="view-divider"><button role="switch" aria-checked={view.split} onClick={() => change({...view,split:!view.split})}>
      <Label text="Split by date"/> <span className="view-switch" aria-hidden="true" />
    </button></div>
    {toggleFit&&view.layout==='square'&&<div className="view-divider">
      <button aria-pressed={fit} onClick={()=>{if(!fit)toggleFit()}}><Label text="Fit previews"/></button>
      <button aria-pressed={!fit} onClick={()=>{if(fit)toggleFit()}}><Label text="Fill previews"/></button>
    </div>}
    <div className="view-divider"><label htmlFor="gallery-card-size"><Label text="Card size"/> <span>{sizes[view.size]}</span></label>
      <input id="gallery-card-size" type="range" min="0" max={sizes.length-1} step="1" value={view.size}
        aria-valuetext={sizes[view.size]} onChange={e => change({...view,size:e.currentTarget.valueAsNumber})}/>
    </div>
  </section>
}

export function groupGallery(cards: GalleryItem[], split: boolean, pending: boolean) {
  const groups = new Map<string,{title:string; items:GalleryItem[]; queue:boolean}>()
  function group(date?: Date) {
    const key = !split ? 'all' : date ? dayKey(date) : 'examples'
    let result = groups.get(key)
    if (!result) {
      const title = !split ? '' : date ? date.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}) : 'Examples'
      result = {title,items:[],queue:false}
      groups.set(key,result)
    }
    return result
  }
  if (pending) group(new Date()).queue = true
  for (const card of cards) group(card.receipt ? new Date(card.receipt.createdAt) : undefined).items.push(card)
  return groups
}
