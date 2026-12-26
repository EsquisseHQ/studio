'use client'
import { studioImageModels, isStudioImage } from '../../../lib/studio-image-models'
import { useCopy } from '../../i18n'
import { useDisplay } from '../../display-currency'
import { useEffect, useState } from 'react'
import { authClient } from '../../../lib/auth-client'
import { readComparisons, historyDays, type RoutingSample } from '../../../lib/routing-history'
import { usd as quoteUsd } from '../../../lib/regie-routing'
import { CreditPreview } from './credit-preview'
import { AuthDialog } from '../../auth-dialog'
import { Icon } from './api-icon'
import { DatePicker, dateLabel, dayMs, type Period } from './analytics-dates'
import './analytics.css'

type UsageRow = {hour:string; model:string; requests:number; cents:number; billed:number}
type Report = {rows:UsageRow[]; balance:number}
const modelName = (id:string) => studioImageModels.find(model=>model.id===id)?.name ?? id
const utcDay = (ms:number) => new Date(ms).toISOString().slice(0,10)
const shortDate = (date:string) => dateLabel(date,{month:'short',day:'numeric'})

export function activity(rows:UsageRow[],period:Period) {
  const start = Date.parse(period.start)
  const days = (Date.parse(period.end)-start)/dayMs+1
  const step = days===1 ? dayMs/24 : dayMs*Math.ceil(days/31)
  const buckets = Array.from({length:Math.ceil(days*dayMs/step)},(_,i)=>{
    const time = start+i*step
    const last = Math.min(time+step-dayMs,Date.parse(period.end))
    const label = days===1 ? String(i).padStart(2,'0')+':00' : step===dayMs ? shortDate(utcDay(time)) : shortDate(utcDay(time))+' – '+shortDate(utcDay(last))
    return {label,cents:0,requests:0,models:{} as Record<string,{cents:number;requests:number}>}
  })
  for (const row of rows) {
    const bucket = buckets[Math.floor((Date.parse(row.hour+':00:00Z')-start)/step)]
    if (bucket) {
      bucket.cents+=row.cents; bucket.requests+=row.requests
      const model=bucket.models[row.model] ??= {cents:0,requests:0}
      model.cents+=row.cents; model.requests+=row.requests
    }
  }
  return buckets
}

function exportCsv(rows:UsageRow[],period:Period) {
  const lines = ['Hour (UTC),Model,Requests,Spend (USD)',...rows.map(row=>
    [row.hour+':00Z',modelName(row.model),row.requests,(row.cents/100).toFixed(2)].join(','))]
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url; a.download='esquisse-api-'+period.start+'_'+period.end+'.csv'; a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

type Preset = 'month'|'today'|'custom'
type Selection = {period:Period; preset:Preset}

function selectPreset(today:string,preset:'today'|'month'):Selection {
  return {preset,period:{start:preset==='today'?today:today.slice(0,8)+'01',end:today}}
}
function periodName({preset,period}:Selection) {
  if (preset==='month') return 'This month'
  if (preset==='today') return 'Today'
  return period.start===period.end ? dateLabel(period.end) : shortDate(period.start)+' – '+dateLabel(period.end)
}

export function useReport(owner:string|undefined,period:Period) {
  const [revision,setRevision]=useState(0)
  const [result,setResult]=useState<{key:string;data?:Report;error?:string}>()
  const {start,end}=period
  const key=[owner,start,end,revision].join('/')
  useEffect(()=>{
    if (!owner) return
    const controller=new AbortController()
    async function load() {
      try {
        const response=await fetch('/api/account/usage?'+new URLSearchParams({start,end}),{signal:controller.signal,cache:'no-store'})
        if (!response.ok) throw new Error()
        const data:Report=await response.json()
        if (!controller.signal.aborted) setResult({key,data})
      } catch {if (!controller.signal.aborted) setResult({key,error:'Could not load API usage.'})}
    }
    void load()
    return ()=>controller.abort()
  },[key,owner,start,end])
  const current=result?.key===key ? result : undefined
  return {data:current?.data,error:current?.error,refresh:()=>setRevision(n=>n+1)}
}

function Chart({rows,period,metric,mini=false,empty}:{rows:UsageRow[];period:Period;metric:'cents'|'requests';mini?:boolean;empty?:React.ReactNode}) {
  const ui=useCopy()
  const fx=useDisplay()
  const buckets=activity(rows,period)
  const max=Math.max(0,...buckets.map(b=>b[metric]))
  const labelStep=Math.ceil(buckets.length/10)
  return <div className={'ua-plot'+(mini?' ua-mini':'')} aria-label={metric==='cents'?ui("Spend over time"):ui("Request volume")}>
    <div className={'ua-bars'+(max?'':' ua-no-values')}>
      {buckets.map((b,i)=>{
        const value=b[metric]
        const tip=b.label+' UTC · '+fx.centsText(b.cents)+(fx.converted?' · '+fx.title(b.cents/100):'')+' · '+b.requests+' requests'
        return <div key={i} className="ua-bar" title={tip} aria-label={tip}>
          {max ? <div className="ua-stack" style={{height:(100*value/max)+'%'}}>{Object.entries(b.models).map(([id,count])=>
            count[metric]>0 && <i key={id} className={(isStudioImage(id)||id==='demo')?'ua-demo':'ua-live'} style={{flex:count[metric]}}/>)}</div> :
            <i aria-hidden="true" className="ua-ghost" style={{height:[43,70,32,20,42,55,43,86,75][i%9]+'%'}}/>}
        </div>
      })}
      {!mini && empty && <div className="ua-chart-state" role="status">{empty}</div>}
    </div>
    {!mini && <div className="ua-ticks">{buckets.map((b,i)=><span key={i} title={b.label}>{i%labelStep===0?b.label:''}</span>)}</div>}
  </div>
}

type ReportState = ReturnType<typeof useReport>

function ReportSection({kind,initial,today,owner,main}:{kind:'overview'|'usage';initial:Selection;today:string;owner?:string;main:ReportState}) {
  const ui=useCopy()
  const fx=useDisplay()
  const [selection,setSelection]=useState(initial)
  const {period,preset}=selection
  const shared=period.start===initial.period.start && period.end===initial.period.end
  const separate=useReport(shared?undefined:owner,period)
  const report=shared?main:separate
  const {data}=report
  const rows=data?.rows ?? []
  const total=rows.reduce((n,r)=>n+r.cents,0)
  const requests=rows.reduce((n,r)=>n+r.requests,0)
  const days=1+(Date.parse(period.end)-Date.parse(period.start))/dayMs
  const models=new Map<string,{cents:number;requests:number}>()
  for (const row of rows) {
    const model=models.get(row.model) ?? {cents:0,requests:0}
    model.cents+=row.cents;model.requests+=row.requests;models.set(row.model,model)
  }
  const title=kind==='overview'?'Overview':'Usage over time'
  return <section aria-label={title} className="ua-section">
    <div className="ua-section-head"><h2>{title}</h2><div className="ua-actions">
      <button className="ua-button ua-icon" aria-label={'Refresh '+title} disabled={!owner} onClick={report.refresh}><Icon name="repeat"/></button>
      <DatePicker today={today} period={period} presetLabel={periodName(selection)} selectPreset={p=>setSelection(selectPreset(today,p))}
        apply={p=>setSelection({period:p,preset:'custom'})}/>
      <button className="ua-button" disabled={!data} onClick={()=>data && exportCsv(data.rows,period)}><Icon name="download"/>{ui("Export CSV")}</button></div></div>
    {report.error && <p role="alert">{report.error}</p>}
    {kind==='overview' ? <div className="ua-grid ua-overview">
      <article><strong>{data?fx.cents(total):'—'}</strong><h3>{preset==='month'?ui("Monthly spend"):preset==='today'?ui("Today’s spend"):ui("Period spend")}</h3>
        <dl><div><dt>{ui("Billed requests")}</dt><dd>{data?rows.reduce((n,r)=>n+r.billed,0):'—'}</dd></div><div><dt>{ui("Total requests")}</dt><dd>{data?requests:'—'}</dd></div></dl></article>
      <article><strong>{data?fx.cents(total/days):'—'}</strong><h3>{ui("Daily burn")}</h3><p>{ui("Average over selected period")}</p></article></div> :
      <div className="ua-grid ua-usage"><article><strong>{data?requests:'—'}</strong><h3>{ui("Requests")} {preset==='custom'?'in selected period':periodName(selection).toLowerCase()}</h3>
        <Chart rows={rows} period={period} metric="requests" empty={data && !requests?'No requests in this period.':undefined}/></article>
        <article className="ua-ranking"><h3>{ui("Top models by spend")}</h3><table aria-label={ui("Top models by spend")}><tbody>
        {Array.from(models).sort((a,b)=>b[1].cents-a[1].cents || b[1].requests-a[1].requests).map(([id,m])=>
          <tr key={id}><th scope="row"><i aria-hidden="true" className={(isStudioImage(id)||id==='demo')?'ua-demo':'ua-live'}/>{modelName(id)}</th><td aria-label={ui("Requests")}>{m.requests}</td><td aria-label={ui("Spend")}>{fx.cents(m.cents)}</td></tr>)}</tbody></table>
        {!models.size && <p>{data?ui("No model activity in this period."):ui("No usage to display.")}</p>}</article></div>}
  </section>
}

function RoutingSavings({owner}:{owner?:string}){
  const ui=useCopy()
  const fx=useDisplay()
  const [history,setHistory]=useState<RoutingSample[]>([])
  const [demo,setDemo]=useState<boolean>()
  useEffect(()=>{
    const refresh=()=>setHistory(readComparisons(owner))
    refresh()
    window.addEventListener('storage',refresh)
    window.addEventListener('focus',refresh)
    return ()=>{window.removeEventListener('storage',refresh);window.removeEventListener('focus',refresh)}
  },[owner])
  const samples=demo??(history.length>0&&history.every(r=>r.demo))
  const rows=history.filter(r=>r.demo===samples)
  const reference=rows.reduce((n,r)=>n+r.reference,0)
  const chosen=rows.reduce((n,r)=>n+r.total,0)
  const delta=Number((reference-chosen).toFixed(7))
  const money=(value:number)=>fx.amount(value,quoteUsd.format(value))
  const days=Array.from({length:historyDays},(_,i)=>utcDay(Date.now()-(historyDays-1-i)*dayMs))
    .map(day=>({day,total:rows.filter(r=>r.day===day).reduce((n,r)=>n+r.reference-r.total,0)}))
  const peak=Math.max(...days.map(d=>Math.abs(d.total)),1e-7)
  return <section className="ua-section ua-savings" aria-label={ui("Routing savings")}>
    <div className="ua-section-head"><h2>{ui("Routing savings · Last 30 days")}</h2>
      <div className="ua-segment">{[false,true].map(value=><button key={String(value)} aria-pressed={samples===value}
        onClick={()=>setDemo(value)}>{value?ui("Demo"):ui("Estimates")}</button>)}</div>
    </div>
    <div className="ua-saving-body">
      <div><small>{samples?ui("Demo"):ui("Estimated")} {ui("net")} {delta<0?'extra cost':'savings'}</small>
        <strong data-loss={delta<0}>{rows.length?money(Math.abs(delta)):'—'}</strong>
        <small>{rows.length?<>{money(chosen)} {ui("selected ·")} {money(reference)} {ui("next best")}</>:ui("No comparable previews in this period.")}</small>
      </div>
      <div className="ua-saving-days" role="img" aria-label={ui("Daily net estimates, green for savings and amber for extra cost")}>
        {days.map(d=><i key={d.day} title={d.day+' · '+fx.text(d.total,quoteUsd.format(d.total))+(fx.converted?' · '+fx.title(d.total):'')} data-loss={d.total<0} data-empty={!d.total}
          style={{height:Math.max(4,100*Math.abs(d.total)/peak)+'%'}}/>)}
      </div>
    </div>
    {rows.length>0 && <details><summary>{ui("Comparison history (")}{rows.length})</summary>
      <div className="ua-saving-list">{rows.map((r,i)=><div key={i}>
        <div><b>{r.model}</b><small>{r.day} · {r.unit}</small>
          <small>{r.provider} {money(r.total)} {ui("vs")} {r.other} {money(r.reference)}</small></div>
        <b data-loss={r.total>r.reference}>{r.total>r.reference?'−':r.total<r.reference?'+':''}{money(Math.abs(r.reference-r.total))}</b>
      </div>)}</div></details>}
    <small>{ui("Local previews only · Each distinct comparison counts once per UTC day. Fees included. No charges.")}</small>
  </section>
}

export function Analytics({today}:{today:string}) {
  const ui=useCopy()
  const fx=useDisplay()
  const [selection,setSelection]=useState(()=>selectPreset(today,'month'))
  const {data:session,isPending}=authClient.useSession()
  const owner=session?.user.id
  const main=useReport(owner,selection.period)
  const [signIn,setSignIn]=useState(false)
  const [credit,setCredit]=useState<'funds'|'auto'|null>(null)
  const rows=main.data?.rows ?? []
  const spend=main.data?fx.cents(rows.reduce((n,r)=>n+r.cents,0)):'—'
  const count=rows.reduce((n,r)=>n+r.requests,0)
  const spendLabel='Spend '+(selection.preset==='custom'?'in selected period':periodName(selection).toLowerCase())
  const actions=<div className="ua-actions ua-funding"><button className="ua-button" onClick={()=>setCredit('funds')}><Icon name="wallet"/>{ui("Add funds")}</button>
    <button className="ua-button" onClick={()=>setCredit('auto')}><Icon name="repeat"/>{ui("Auto top-up")}</button></div>
  const guest=!isPending && !owner
  const chartState=main.error ? <button onClick={main.refresh}>{ui("Retry loading usage")}</button> : guest ? <button onClick={()=>setSignIn(true)}>{ui("Sign in to see your API usage ↗")}</button> :
    !main.data?'Loading usage…':!rows.some(r=>r.cents)?'No charges in this period.':undefined
  return <section className="ua">
    <header className="ua-head"><h1>{ui("Analytics")}</h1>
      <div className="ua-segment" aria-label={ui("Reporting period")}>{(['month','today'] as const).map(value=><button key={value} aria-pressed={selection.preset===value}
        onClick={()=>setSelection(selectPreset(today,value))}>{value==='today'?ui("Today"):ui("This month")}</button>)}</div>
      <DatePicker today={today} period={selection.period} apply={period=>setSelection({period,preset:'custom'})}/></header>
    <div className="ua-summary"><h2>{spendLabel}</h2><strong>{spend}</strong>{actions}
      {selection.preset==='custom' && <small>{periodName(selection)} {ui("· UTC")}</small>}</div>
    <Chart rows={rows} period={selection.period} metric="cents" empty={chartState}/>
    {!isPending && <RoutingSavings key={owner??'guest'} owner={owner}/>}
    {(['overview','usage'] as const).map(kind=><ReportSection key={[kind,owner,selection.preset,selection.period.start,selection.period.end].join('/')}
      kind={kind} initial={selection} today={today} owner={owner} main={main}/>)}
    <section aria-label={ui("Other")} className="ua-section"><div className="ua-section-head"><h2>{ui("Other")}</h2></div>
      <div className="ua-grid ua-other"><article><strong>{main.data?fx.cents(main.data.balance):'—'}</strong><h3>{ui("Account balance")}</h3>{actions}</article>
        <article><strong>{spend}</strong><h3>{spendLabel}</h3><Chart rows={rows} period={selection.period} metric="cents" mini/></article>
        <article><strong>{main.data?count:'—'}</strong><h3>{ui("Requests")} {selection.preset==='custom'?'in selected period':periodName(selection).toLowerCase()}</h3>
          <Chart rows={rows} period={selection.period} metric="requests" mini/></article></div>
    </section>
    {signIn && <AuthDialog close={()=>setSignIn(false)}/>}
    {credit && <CreditPreview mode={credit} balance={main.data?.balance ?? null} close={()=>setCredit(null)}/>}
  </section>
}
