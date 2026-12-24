import { apiMarkupCents } from '../../../lib/api-store'
import { loadImageMarket } from '../../../lib/image-market-server'
import { comparisonRows, priceMargins, type PriceRow } from '../../../lib/price-comparison'

export type CatalogRate = { label:string; dollars:number; amount:string; unit:string; detail:string }
export type CatalogPrices = Record<string,CatalogRate | undefined>

// Keep supplier cost out of the retail price. Market offers are a separate comparison.
export function catalogPrices(rows:PriceRow[]):CatalogPrices {
  const best = new Map<string,{cents:number; own:boolean; rate:CatalogRate}>()
  for (const row of rows) {
    const video = row.category === 'video'
    if (!video && row.category !== 'image') continue
    const id = video ? row.name : new URL(row.href,'https://esquisse.local').searchParams.get('model')
    if (!id) continue
    const supplier = row.suppliers[0]
    const {price} = priceMargins(supplier?.estimated ? null : supplier?.cents ?? null,row.fee)
    const offer = row.offers.filter(o=>o.cents !== null && !o.estimated).sort((a,b)=>a.cents!-b.cents!)[0]
    const cents = price ?? offer?.cents
    if (cents == null) continue
    const own = price !== null
    const previous = best.get(id)
    if (previous && (previous.own === own ? previous.cents <= cents : previous.own)) continue
    // API video quotes in comparisonRows cover five seconds of output.
    const dollars = cents / (video ? 500 : 100)
    const source = own ? 'Esquisse API' : offer.name + ' · market reference'
    best.set(id,{cents,own,rate:{
      label:own ? 'API from' : 'Market from',
      dollars,amount:'$'+dollars.toLocaleString('en-US',{minimumFractionDigits:video ? 3 : 2,maximumFractionDigits:4}),
      unit:video ? 's' : 'image',
      detail:source + ' · ' + row.unit,
    }})
  }
  return Object.fromEntries([...best].map(([id,value])=>[id,value.rate]))
}

export async function loadCatalogPrices() {
  return catalogPrices(comparisonRows('api',apiMarkupCents(),await loadImageMarket()))
}
