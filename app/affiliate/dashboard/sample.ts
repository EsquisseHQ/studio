import { byokRate } from '../../../lib/usage-pricing'
import { expiry, minimumPayout, qualification, settle, sum, tierFor, type Tier } from '../offer'

// A fixed reporting date makes every simulated monthly statement reproducible.
export const counts=[1,1,1,0,1,1,1,0,1,1,2,2,3,5,6,9,12,17]
export const last=counts.length-1
export const qualified=sum(counts)
export const current=tierFor(qualified)
export const products=['Studio','API','Video','BYOK','Agentic','Enterprise','Credits'] as const
export const channels=['Tutorials','Newsletter','Social']
export function month(index:number,full=false){
  return new Date(Date.UTC(2025,6+index,1)).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',year:full?'numeric':undefined})
}

function purchase(i:number,start:number,period:number,trial:boolean){
  const n=period-start
  const product=trial?'Video':products[(i-1)%products.length]
  const usage=4000+((i*71+n*47)%165)*100
  const external=product==='BYOK'?Math.max(8000,usage):0
  const provider=external?0:trial?445:usage
  const revenue=trial?600:external?Math.round(external*byokRate):Math.round(provider*1.35)
  const refunds=i===11&&period===last-1?revenue:0
  return {product,external,statement:{
    revenue,refunds,provider,payments:Math.round(revenue*.025),
    infrastructure:Math.round(revenue*.02),support:Math.round(revenue*.01)
  }}
}

function customer(i:number,start:number,tier:Tier,trial=false){
  const id='ES-'+(41000+i*43)
  const rows=Array.from({length:last-start+1},(_,n)=>{
    const period=start+n
    const {product,external,statement}=purchase(i,start,period,trial)
    const result=settle(statement,tier.rate)
    const reversed=result.refunds?settle({...statement,refunds:0},tier.rate).commission-result.commission:0
    const status=result.refunds?'Reversed':period===last?'Pending':period===last-1?'Available':'Paid'
    return {period,id,product,external,reversed,status,rate:tier.rate,...result}
  })
  const total=(key:'revenue'|'eligible'|'commission'|'refunds')=>sum(rows.map(r=>r[key]))
  const net=total('revenue')-total('refunds')
  return {id,start,tier,end:start+tier.months,channel:channels[i%3],rows,net,
    qualified:net>=qualification,eligible:total('eligible'),commission:total('commission')}
}

export function buildPortfolio(){
  const customers:ReturnType<typeof customer>[]=[]
  let qualifiedCount=0
  counts.forEach((count,period)=>{
    for(let i=0;i<count;i++){
      const before=tierFor(qualifiedCount)
      const client=customer(customers.length+1,period,before)
      customers.push(client)
      if(client.qualified)qualifiedCount++
      const next=tierFor(qualifiedCount)
      if(next!==before)for(const c of customers)c.end=expiry(c.end,period,next)
    }
  })
  // A low-spend video generation earns commission but does not advance the tier.
  customers.push(customer(customers.length+1,last,current,true))
  return customers
}

export const customers=buildPortfolio()
export type Customer=typeof customers[number]
export const entries=customers.flatMap(c=>c.rows).sort((a,b)=>b.period-a.period||b.id.localeCompare(a.id))
export type Entry=typeof entries[number]
export const series=counts.map((count,period)=>{
  const rows=entries.filter(row=>row.period===period)
  return {period,count,profit:sum(rows.map(r=>r.eligible)),earned:sum(rows.map(r=>r.commission)),
    clicks:100+count*47+(period*29%137),revenue:sum(rows.map(r=>r.revenue-r.refunds))}
})
export const payouts=series.slice(0,-2).reduce<{period:number;amount:number;from:number}[]>((batches,point)=>{
  const from=(batches.at(-1)?.period??-1)+1
  const amount=sum(series.slice(from,point.period+1).map(p=>p.earned))
  if(amount>=minimumPayout)batches.push({from,period:point.period,amount})
  return batches
},[])
export const balance=(status:string)=>sum(entries.filter(r=>r.status===status).map(r=>r.commission))
