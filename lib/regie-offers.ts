import { museModel, museSupplier, museCost } from './studio-image-models'
import { imageCapabilities } from './image-settings'
import { formats, formatSize } from './image-formats'
import { comparisonRows, tokenComparisonRows } from './price-comparison'
import { loadImageMarket } from './image-market-server'
import benchmarks from './aa-benchmarks.json'
import type { RouteOption } from './regie-routing'
import type { DatabaseSync } from 'node:sqlite'

export async function studioOffers(store:DatabaseSync,owner:string,kind:RouteOption['kind']) {
  const rows = kind==='models'?[]:comparisonRows('api',0,await loadImageMarket()).filter(row=>row.category===kind)
  const accounts = store.prepare('SELECT provider,balance,checked FROM api_providers WHERE owner=? AND stale=0 AND balance>0').all(owner)
  const options:RouteOption[]=[]
  // A single published Studio reference per variant, independent of BYOK accounts.
  // This is a comparison unit, never an authorization to charge the account.
  if(kind==='image') {
    const checked=Date.now()
    // The three simulator prices are illustrative. Only Muse has a live rate.
    for(const size of imageCapabilities[museModel.id].resolution) {
      for(const ratio of formats) {
        if(!formatSize(museModel.id,ratio))continue
        options.push({provider:'Esquisse',supplier:museSupplier,kind,checked,expires:checked+86400000,balance:null,
          model:museModel.name,id:museModel.id,unit:'1 image · '+size+' · '+ratio,price:museCost(size)/100,
          quality:ratio==='Auto'?null:parseFloat(size)*1024})
      }
    }
  }
  for(const account of accounts) {
    const checked=Date.parse(String(account.checked))
    const base={checked,balance:Number(account.balance),expires:checked+86400000}
    if(account.provider==='openrouter') {
      if(kind!=='models') continue
      for(const model of tokenComparisonRows()) {
        const rate=model.platforms.find(p=>p.name==='OpenRouter')
        if(!rate || rate.rates[0]===null || rate.rates[1]===null) continue
        const benchmark=benchmarks.models[model.id as keyof typeof benchmarks.models]
        options.push({...base,provider:'OpenRouter',kind:'models',model:model.name,id:model.id,
          unit:'1K in + 1K out · '+rate.checked,price:(rate.rates[0]+rate.rates[1])/1000,
          quality:benchmark?.score??null,agentic:benchmark?.agentic??null})
      }
      continue
    }
    const provider=account.provider==='fal'?'fal':'WaveSpeed'
    for(const row of rows) {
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
