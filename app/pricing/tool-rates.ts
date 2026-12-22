import { priceMargins, tokenMetrics, type PriceRow, type TokenModel, type Category } from '../../lib/price-comparison'

export type Source = 'esquisse'|'market'|'catalog'
export type Rate = {
  id:string; name:string; mark:PriceRow['mark']|{icon:string}; category:Category; unit:string
  supplier:string; url?:string; href:string; platforms:number
  esquisse:number|null; market:number|null; catalog:number|null
}

// All values are USD per exact configuration. Never substitute a supplier quote for a missing retail rate.
export function toolRates(rows:PriceRow[], tokens:TokenModel[]):Rate[] {
  const media = rows.map(row=>{
    const supplier = row.suppliers[0]
    const offers = row.offers.filter(o=>o.cents!==null && !o.estimated)
    const {price} = priceMargins(supplier?.estimated ? null : supplier?.cents ?? null,row.fee)
    return {
      id:row.id, name:row.name, mark:row.mark, category:row.category, unit:row.unit,
      supplier:supplier?.name ?? '—', url:supplier?.source, href:row.href, platforms:offers.length,
      esquisse:price===null ? null : price/100,
      market:offers.length ? offers.reduce((total,o)=>total+o.cents!,0)/offers.length/100 : null,
      catalog:null
    }
  })
  const language = tokens.flatMap(model=>tokenMetrics.map((metric,i)=>({
    id:model.id, name:model.name, mark:{icon:model.icon}, category:'models' as const, unit:metric+' · 1M tokens',
    supplier:model.provider, url:model.source, href:model.source, platforms:model.market[i].count,
    esquisse:null, market:model.market[i].mean, catalog:model.catalog[i]
  })))
  return [...media,...language]
}

export function ranking(rows:Rate[], source:Source) {
  const sorted = rows.flatMap(row=>row[source]===null ? [] : [{row,price:row[source]}])
    .sort((a,b)=>a.price-b.price || a.row.name.localeCompare(b.row.name,'en'))
  let rank = 0
  return sorted.map(({row,price},index)=>{
    if (!index || price!==sorted[index-1].price) rank=index+1
    return {row,price,rank}
  })
}
