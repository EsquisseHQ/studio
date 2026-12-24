import type {Decision} from './regie-routing'

export type RoutingSample={
  day:string; model:string; unit:string; provider:string; other:string
  total:number; reference:number; demo:boolean
}
const storageKey=(owner?:string)=>'esquisse.routing.history.v1.'+(owner?'user.'+owner:'guest')
const day=(ms:number)=>new Date(ms).toISOString().slice(0,10)
export const historyDays=30

export function readComparisons(owner?:string,now=Date.now()):RoutingSample[]{
  const start=day(now-(historyDays-1)*86400000)
  try{
    const data=JSON.parse(localStorage.getItem(storageKey(owner))??'[]')
    return Array.isArray(data)?data.filter(r=>r && typeof r.day==='string' && r.day>=start && r.day<=day(now) &&
      [r.model,r.unit,r.provider,r.other].every(x=>typeof x==='string') && typeof r.demo==='boolean' &&
      [r.total,r.reference].every(n=>Number.isFinite(n)&&n>=0)):[]
  }catch{return []}
}

export function recordComparison(route:Decision,owner?:string){
  const [picked,other]=route.offers??[]
  if(!picked||!other||!route.model||!route.unit)return
  const now=Date.now()
  const sample:RoutingSample={day:day(now),model:route.model,unit:route.unit,provider:picked.provider,
    other:other.provider,total:picked.total,reference:other.total,demo:!!route.demo}
  const rows=readComparisons(owner,now)
  // Reopening a preview or pressing Send after reading it counts only once per UTC day.
  if(rows.some(r=>r.day===sample.day && r.model===sample.model && r.unit===sample.unit &&
    r.provider===sample.provider && r.other===sample.other && r.total===sample.total &&
    r.reference===sample.reference && r.demo===sample.demo))return
  try{localStorage.setItem(storageKey(owner),JSON.stringify([sample,...rows]))}catch{/* Optional local history. */}
}
