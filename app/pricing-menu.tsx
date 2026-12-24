import { useCopy } from './i18n'
export const pricingCategories = [
  {id:'image', name:'Image', art:'portrait'},
  {id:'video', name:'Video', art:'coupe'},
  {id:'audio', name:'Audio', art:'wave'},
  {id:'models', name:'Models', art:'chrome'}
] as const

export function PricingMenu() {
  const ui=useCopy()
  return <>
    <div className="image-modes pricing-modes">
      <a className="pricing-overview" href="/pricing?view=all"><strong>{ui("All Model Prices")}</strong></a>
      {pricingCategories.map(category =>
      <a key={category.id} href={'/pricing?category=' + category.id}>
        <img src={'/studies/' + category.art + '.webp'} alt="" loading="lazy" />
        <strong>{ui(category.name)}</strong>
      </a>)}</div>
    <div className="image-menu-columns pricing-shortcuts">
      {priceTools.map(tool=><a key={tool.id} href={'/pricing?view='+tool.id}>
        <PriceToolIcon view={tool.id}/>{ui(tool.name)}
      </a>)}
    </div>
  </>
}

export const priceTools = [
  {id:'compare',name:'Compare Models'},
  {id:'cheapest',name:'Cheapest Models'}
] as const

export function PriceToolIcon({view}:{view:typeof priceTools[number]['id']}) {
  return view==='compare' ? <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="5" width="7" height="14" rx="2" />
    <rect x="14" y="5" width="7" height="14" rx="2" />
    <path d="M6.5 15.5v-3m11 3v-7" />
  </svg> : <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 5a2 2 0 0 1 2-2h7l9 9a2 2 0 0 1 0 2.8L14.8 21a2 2 0 0 1-2.8 0l-9-9Z" />
    <circle cx="7.5" cy="7.5" r="1.25" />
    <path d="m11 16 5-5" />
  </svg>
}
