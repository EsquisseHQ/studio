import { PendingCard, PendingList, WipBadge } from './pending-menu'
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
      <PendingCard key={category.id} name={category.name}>
        <img src={'/studies/' + category.art + '.webp'} alt="" loading="lazy" />
      </PendingCard>)}</div>
    <div className="image-menu-columns pricing-shortcuts">
      <PendingList names={['Compare Models', 'Cheapest Models']} />
      <div className="pricing-ticket">
        <strong>Price Breakdown <WipBadge /></strong><small>FLUX · 1 square image</small>
        <span>Provider <b>{fluxPrice}</b></span>
        <span>Esquisse collects <b>{money(0,'USD')}</b></span>
        <span className="ticket-total">You pay <b>{fluxPrice}</b></span>
      </div>
    </div>
  </>
}
