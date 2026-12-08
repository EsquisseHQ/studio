import { PendingList, WipBadge } from './pending-menu'
import { nanoFeeCents, nanoRoutes } from '../lib/nano-routes'
import { money } from '../lib/types'

export const pricingCategories = [
  {id:'image', name:'Image', art:'portrait'},
  {id:'video', name:'Video', art:'coupe'},
  {id:'audio', name:'Audio', art:'wave'},
  {id:'models', name:'Models', art:'chrome'}
] as const

export function PricingMenu() {
  const cost = nanoRoutes['nano-rendergrid'].standardCents
  return <>
    <div className="image-modes pricing-modes">
      <a className="pricing-overview" href="/pricing?view=all"><strong>All Model Prices</strong></a>
      {pricingCategories.map(category =>
      <a key={category.id} href={'/pricing?category=' + category.id}>
        <img src={'/studies/' + category.art + '.webp'} alt="" loading="lazy" />
        <strong>{category.name}</strong>
      </a>)}</div>
    <div className="image-menu-columns pricing-shortcuts">
      <PendingList names={['Compare Models', 'Cheapest Models']} />
      <div className="pricing-ticket">
        <strong>Price Breakdown <WipBadge /></strong><small>Nano Banana Pro · 1K · 1:1</small>
        <span>Provider <b>{money(cost,'USD')}</b></span>
        <span>Esquisse collects <b>{money(nanoFeeCents,'USD')}</b></span>
        <span className="ticket-total">You pay <b>{money(cost+nanoFeeCents,'USD')}</b></span>
      </div>
    </div>
  </>
}
