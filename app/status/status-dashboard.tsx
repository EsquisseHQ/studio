'use client'
import { useCopy } from '../i18n'
import { useEffect, useRef, useState } from 'react'

const services=[
  {id:'console',name:'Developer console',url:'/more/api',method:'HEAD',expected:200},
  {id:'models',name:'Models API gateway',url:'/v1/images/generations/status-check',method:'GET',expected:401},
  {id:'studio',name:'Model catalog',url:'/models',method:'HEAD',expected:200},
]
const tabs=['Status','Maintenance','Previous incidents'] as const
const dayMs=86400000
const storageKey='esquisse-service-checks-v1'
type Results=Record<string,boolean>
type History=Record<string,Results>
type Tab=typeof tabs[number]
const day=(time:number)=>new Date(time).toISOString().slice(0,10)
const prettyDay=(iso:string)=>new Date(iso).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})

function readHistory():History {
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    return Object.fromEntries(Object.entries(saved).filter(([date,values])=>/^\d{4}-\d{2}-\d{2}$/.test(date) &&
      values && typeof values==='object' && services.every(s=>typeof (values as Results)[s.id]==='boolean'))) as History
  } catch {return {}}
}

function Timeline({days,results}:{days:string[];results:(date:string)=>boolean|undefined}) {
  return <div className="st-timeline">{days.map(date=>{
    const result=results(date)
    const description=prettyDay(date)+' · '+(result===undefined?'No observations':result?'All recorded checks passed':'A check failed')
    return <span key={date} title={description} aria-label={description} data-result={result===undefined?'unknown':result?'ok':'fail'}/>
  })}</div>
}

export function StatusDashboard() {
  const ui=useCopy()
  const [tab,setTab]=useState<Tab>('Status')
  const [history,setHistory]=useState<History>({})
  const [report,setReport]=useState<{time:number;results:Results}>()
  const [checking,setChecking]=useState(true)
  const [auto,setAuto]=useState(false)
  const [revision,setRevision]=useState(0)
  const [groups,setGroups]=useState({API:true,Platform:false})
  const updates=useRef<HTMLDetailsElement>(null)
  useEffect(()=>{
    setHistory(readHistory())
    const pickTab=()=>{
      const current=tabs.find(t=>t.toLowerCase().replace(' ','-')===location.hash.slice(1))
      setTab(current ?? 'Status')
    }
    pickTab();window.addEventListener('hashchange',pickTab)
    return ()=>window.removeEventListener('hashchange',pickTab)
  },[])
  useEffect(()=>{
    const controller=new AbortController()
    const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])
    setChecking(true)
    async function check() {
      const results:Results=Object.fromEntries(await Promise.all(services.map(async s=>{
        try {
          const response=await fetch(s.url,{method:s.method,signal,credentials:'omit',cache:'no-store',redirect:'error'})
          return [s.id,response.status===s.expected]
        } catch {return [s.id,false]}
      })))
      if (controller.signal.aborted) return
      const time=Date.now(),today=day(time)
      setReport({time,results});setChecking(false)
      const previous=readHistory()
      const logged=Object.fromEntries(Object.entries(previous).filter(([key])=>key>=day(time-89*dayMs) && key<=today))
      logged[today]=Object.fromEntries(services.map(s=>[s.id,results[s.id] && previous[today]?.[s.id]!==false]))
      setHistory(logged)
      try {localStorage.setItem(storageKey,JSON.stringify(logged))} catch {}
    }
    void check()
    return ()=>controller.abort()
  },[revision])
  useEffect(()=>{
    if (!auto) return
    const timer=window.setInterval(()=>setRevision(n=>n+1),60000)
    return ()=>clearInterval(timer)
  },[auto])
  const days=report?Array.from({length:90},(_,i)=>day(report.time-(89-i)*dayMs)):[]
  const failures=Object.entries(history).sort(([a],[b])=>b.localeCompare(a)).filter(([,values])=>Object.values(values).includes(false))
  const ok=report && Object.values(report.results).every(Boolean)
  return <main className="st-page"><div className="st-wrap"><header className="st-header">
    <a className="st-brand" href="/more/api"><img src="/esquisse-logo.png" alt="" width="26" height="26"/>Esquisse</a>
    <nav aria-label={ui("Status navigation")}>{tabs.map(t=><a key={t} href={'#'+t.toLowerCase().replace(' ','-')}
      aria-current={tab===t?'page':undefined} onClick={()=>setTab(t)}>{ui(t)}</a>)}</nav>
    <details ref={updates} className="st-updates" onKeyDown={e=>{if(e.key==='Escape') updates.current?.removeAttribute('open')}}>
      <summary>{ui("Get updates")}</summary><div><button disabled={checking} onClick={()=>{setRevision(n=>n+1);updates.current?.removeAttribute('open')}}>{ui("Check now")}</button>
      <label><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> {ui("Refresh every minute while open")}</label></div></details>
  </header>
  {tab==='Status' ? <>
    <div className="st-hero"><span aria-hidden="true" className={'st-symbol '+(!report?'waiting':ok?'ok':'fail')}>{!report?'…':ok?'✓':'!'}</span>
      <h1>{!report?ui("Checking services"):ok?ui("All monitored services are online"):ui("Some service checks failed")}</h1>
      <p>{report?'Last checked '+new Date(report.time).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short'}):ui("Connecting to Esquisse…")}</p></div>
    <div className="st-card">{(['API','Platform'] as const).map(group=>{
      const items=group==='API'?services.slice(0,2):services.slice(2)
      return <section key={group}><button className="st-group" aria-expanded={groups[group]} onClick={()=>setGroups(g=>({...g,[group]:!g[group]}))}>
        <strong>{group} <span>{ui("— Esquisse")}</span></strong><span>{ui("90 days")} <b>{groups[group]?'⌄':'›'}</b></span></button>
        {groups[group]?items.map(s=><div className="st-service" key={s.id}><div className="st-line"><strong><i data-ok={report?.results[s.id]}/>{ui(s.name)}</strong>
          <span>{!report?ui("Checking"):report.results[s.id]?ui("Operational"):ui("Unreachable")}</span></div>
          <Timeline days={days} results={d=>history[d]?.[s.id]}/><div className="st-axis"><span>{days[0] && prettyDay(days[0])}</span><span>{ui("Today")}</span></div>
        </div>):<Timeline days={days} results={d=>history[d] && items.every(s=>history[d][s.id])}/>}</section>
    })}</div><p className="st-note">{ui("Checks run from this browser. Gray days have no recorded checks. The gateway check verifies API access, without running a model.")}</p>
  </>:<><div className="st-hero"><h1>{tab}</h1></div><section className="st-card st-log">
    {tab==='Maintenance'?<h2>{ui("No maintenance notices published.")}</h2>: failures.length? <><h2>{ui("Failed checks recorded in this browser")}</h2>{failures.map(([date,values])=>
      <p key={date}><strong>{prettyDay(date)}</strong> · {services.filter(s=>!values[s.id]).map(s=>s.name).join(', ')}</p>)}</>:
      <h2>{ui("No failed checks recorded in this browser.")}</h2>}</section></>}
  </div></main>
}
