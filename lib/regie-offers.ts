import { comparisonRows, tokenComparisonRows } from './price-comparison'
import { loadImageMarket } from './image-market-server'
import benchmarks from './aa-benchmarks.json'
import type { RouteOption } from './regie-routing'
import type { DatabaseSync } from 'node:sqlite'

export async function regieOffers(store:DatabaseSync,owner:string) {
  const rows = await loadImageMarket()
  const accounts = store.prepare('SELECT provider,balance,checked FROM api_providers WHERE owner=? AND stale=0 AND balance>0').all(owner)
  const options:RouteOption[]=[]
  for(const account of accounts) {
    const checked=Date.parse(String(account.checked))
    const base={checked,balance:Number(account.balance),expires:checked+86400000}
    if(account.provider==='openrouter') {
      for(const model of tokenComparisonRows()) {
        const rate=model.platforms.find(p=>p.name==='OpenRouter')
        if(!rate || rate.rates[0]===null || rate.rates[1]===null) continue
        options.push({...base,provider:'OpenRouter',kind:'models',model:model.name,id:model.id,
          unit:'1K in + 1K out · '+rate.checked,price:(rate.rates[0]+rate.rates[1])/1000,
          quality:benchmarks.models[model.id as keyof typeof benchmarks.models]?.score??null})
      }
      continue
    }
    const provider=account.provider==='fal'?'fal':'WaveSpeed'
    for(const row of comparisonRows('api',0,rows)) {
      const offer=row.offers.find(o=>o.name===provider)
      const speech=row.category==='audio' && row.suppliers[0]?.name===provider
      const cents=speech?row.suppliers[0].cents:offer?.cents
      if(cents==null || offer?.estimated) continue
      const size=row.variant
      const quality=size?parseFloat(size)*(size.endsWith('K')?1024:1):null
      options.push({...base,provider,kind:row.category,model:row.name,id:row.id,unit:row.unit,price:cents/100,quality,
        expires:offer?.checked?Math.min(base.expires,Date.parse(offer.checked)+86400000):base.expires})
    }
  }
  return options
}
