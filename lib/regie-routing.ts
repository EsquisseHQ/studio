export const priorities = {cost:'Cheapest',speed:'Fastest',quality:'Quality'} as const
export type Priority = keyof typeof priorities
export const tasks = {models:'Language models',image:'Image',video:'Video',audio:'Speech'}
export type Task = keyof typeof tasks
import { byokRate } from './usage-pricing'
export type RouteOption = {
  provider:string; checked:number; expires:number; balance:number|null
  kind:Task; model:string; id:string; unit:string
  price:number; quality:number|null; agentic?:number|null; latencyMs?:number; supplier?:string; available?:boolean
}
export type Comparison = {provider:string;total:number}
export type Decision = {provider?:string; supplier?:string; detail:string; modelId?:string; estimate?:string; model?:string; unit?:string; reason?:string; duration?:string; demo?:boolean; priceOnly?:boolean
  offers?:Comparison[]; fallback?:string; fallbackFrom?:string}
export type PreviousRoute=Required<Pick<Decision,'provider'|'model'|'unit'>> & {modelId?:string}
export type RouteScope = {count?:number; model?:string; second?:string; operation?:string; agentic?:boolean; providers?:string[]; size?:string; ratio?:string}
export const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:7})
const normalize=(text:string)=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-_]/g,' ')

// This chooses a preview locally. No prompt or attachment is sent to a provider.
export function chooseRoute(options:RouteOption[],priority:Priority,kind:Task,prompt:string,primary:string,now=Date.now(),scope:RouteScope={},previous?:PreviousRoute):Decision {
  const text=normalize(prompt)
  const size=scope.size?.toLowerCase() || text.match(/\b(?:[0-9](?:\.5)?k|\d{3,4}p)\b/)?.[0]
  const count=scope.count??1
  const entries=options.filter(o=>o.kind===kind && o.available!==false && o.expires>now && o.checked<=now && now-o.checked<86400000 &&
    (o.balance===null?o.provider==='Esquisse':o.balance>0) && Number.isFinite(o.price) && o.price>=0 && (!scope.providers || scope.providers.includes(o.provider)))
  const named=kind==='models'?undefined:entries.filter(o=>text.includes(normalize(o.model))).sort((a,b)=>b.model.length-a.model.length)[0]
  const candidates=entries.filter(o=>{
    if (kind==='models' && primary!=='auto' && primary!==o.id) return false
    if (scope.model ? o.model!==scope.model : named && named.model!==o.model) return false
    if ((kind==='video'||kind==='image') && size && !o.unit.toLowerCase().split(' · ').includes(size)) return false
    if (scope.ratio && !o.unit.split(' · ').includes(scope.ratio)) return false
    if (kind==='video' && /\bedit\b/i.test(o.model)!==(scope.operation ? scope.operation==='edit' : /\bedit\b/.test(text))) return false
    return true
  }).flatMap(o=>{
    const second=kind==='models' && scope.second ? entries.find(other=>other.provider===o.provider && other.id===scope.second) : undefined
    if(kind==='models' && scope.second && (!second || second.id===o.id))return []
    const debit=second ? o.price+second.price : o.price*count
    if(o.balance!==null && debit>o.balance)return []
    // Managed prices are final. Only external credits incur the additional service fee.
    const price=o.provider==='Esquisse'?debit:debit*(1+byokRate)
    const latencyMs=second?Math.max(o.latencyMs??NaN,second.latencyMs??NaN):o.latencyMs
    return [{...o,price,latencyMs,quality:scope.agentic?o.agentic??null:o.quality,model:second?o.model+' + '+second.model:o.model,
      unit:second?o.unit+' per model':count>1?count+' × '+o.unit:o.unit}]
  })
  // Keep the model and format fixed on failover. A change to the user's selection
  // starts a new ranking instead of reusing the previous request.
  const unitKey=(unit:string)=>kind==='models'?unit.split(' · ')[0]:unit
  const compatible=(o:typeof candidates[number],model:string,unit:string,id?:string)=>
    o.model===model && unitKey(o.unit)===unitKey(unit) && (kind!=='models'||o.id===id)
  const exact=previous?candidates.filter(o=>compatible(o,previous.model,previous.unit,previous.modelId)):[]
  const fallbackFrom=previous && !exact.some(o=>o.provider===previous.provider)?previous.provider:undefined
  const pool=fallbackFrom?exact:candidates
  const timed=pool.filter(o=>o.latencyMs!==undefined && Number.isFinite(o.latencyMs) && o.latencyMs>0)
  // Show a price comparison without claiming a speed winner.
  const priceOnly=priority==='speed' && !timed.length
  const byTime=priority==='speed' && !priceOnly
  const ranked=(byTime?timed:pool).sort((a,b)=>{
    if (byTime && a.latencyMs!==b.latencyMs) return a.latencyMs!-b.latencyMs!
    if (priority==='quality' && a.quality!==b.quality) return (b.quality??-1)-(a.quality??-1)
    return a.price-b.price || b.checked-a.checked || a.model.localeCompare(b.model) || a.provider.localeCompare(b.provider)
  })
  const best=ranked[0]
  if(!best && fallbackFrom)return {fallbackFrom,detail:fallbackFrom+' unavailable. No selected provider can match this model and format.'}
  if (!best) return {detail:tasks[kind]+' · No eligible route. Check model, rates and balances.'}
  // The reference is the cheapest other eligible provider for the exact same work.
  // Language-model units include the date on which the rate was checked.
  const sameOffer=(o:typeof best)=>compatible(o,best.model,best.unit,best.id)
  const alternatives=candidates.filter(o=>o.provider!==best.provider && sameOffer(o)).sort((a,b)=>a.price-b.price)
  const fallback=ranked.find(o=>o.provider!==best.provider && sameOffer(o))??alternatives[0]
  const offers=[best,...alternatives.filter((o,i)=>alternatives.findIndex(r=>r.provider===o.provider)===i)]
    .map(o=>({provider:o.provider,total:Number(o.price.toFixed(7))}))
  const duration=byTime?Number((best.latencyMs!/1000).toFixed(3))+' s':undefined
  const reason=priority==='quality' ? best.quality===null?'Quality unknown · lowest cost':scope.agentic?'Agentic Elo '+Math.round(best.quality):kind==='models'?'Benchmark '+best.quality.toFixed(1):'Highest resolution'
    :duration?'Fastest · '+duration
    :priceOnly?'No timing data · lowest price shown':'Lowest cost'
  const estimate=usd.format(best.price)
  return {provider:best.provider,supplier:best.supplier,priceOnly,modelId:kind==='models'?best.id:undefined,model:best.model,unit:best.unit,reason,estimate,duration,
    offers,fallback:fallback?.provider,fallbackFrom,
    detail:[best.model,best.unit,reason,'≈ '+estimate+(best.provider==='Esquisse'?' total':' · Fees included')].join(' · ')}
}
