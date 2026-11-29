import { fluxPrice } from '../lib/catalog'
import { money } from '../lib/types'

export const pricingCategories = [
  {id:'image', name:'Image', art:'portrait'},
  {id:'video', name:'Video', art:'coupe'},
  {id:'audio', name:'Audio', art:'wave'},
  {id:'models', name:'Models', art:'chrome'}
] as const

export function PricingMenu() {
  return <>
    <div className="image-modes pricing-modes">{pricingCategories.map(category =>
      <a key={category.id} href={'/pricing?category=' + category.id}>
        <img src={'/studies/' + category.art + '.webp'} alt="" loading="lazy" />
        <strong>{category.name}</strong>
      </a>)}</div>
    <div className="image-menu-columns pricing-shortcuts">
      <div className="image-features">
        <a href="/models?view=compare">Compare Models</a>
        <a href="/pricing?view=cheapest">Cheapest Models</a>
      </div>
      <a className="pricing-ticket" href="/pricing?view=breakdown" aria-label="Price Breakdown">
        <strong>Price Breakdown</strong><small>FLUX · 1 square image</small>
        <span>Provider <b>{fluxPrice}</b></span>
        <span>Esquisse collects <b>{money(0,'USD')}</b></span>
        <span className="ticket-total">You pay <b>{fluxPrice}</b></span>
      </a>
    </div>
  </>
}
