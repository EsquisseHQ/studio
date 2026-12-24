'use client'
import { Label, useCopy } from '../i18n'

import { Money, useDisplay } from '../display-currency'
import { useEffect, useState } from 'react'
import { catalogModels, playgroundUrl } from '../../lib/language-models'
import snapshot from '../../lib/aa-benchmarks.json'
import { ProviderMark } from './provider-mark'
import './language-catalog.css'

type Metric = keyof (typeof snapshot.models)[keyof typeof snapshot.models]
type Column = Metric | 'name'
type Direction = 'ascending' | 'descending'
const benchmarks: Record<string, Record<Metric, number | null>> = snapshot.models
const date = new Date(snapshot.date).toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'})
const columns: {key:Column; label:string; unit:string; detail:string; high?:boolean}[] = [
  {key:'name', label:'Model', unit:'Provider · Effort', detail:'Select two models to compare them in Playground. The effort shown is the configuration tested by Artificial Analysis.'},
  {key:'score', label:'Intelligence', unit:'AA Index', high:true, detail:'Artificial Analysis Intelligence Index v' + snapshot.version + '. A composite score across knowledge, coding, science and professional tasks. Higher is better.'},
  {key:'agentic', label:'Agentic', unit:'Briefcase Elo', high:true, detail:'AA-Briefcase v1.1 measures agentic knowledge work. The overall Elo combines task requirements, analysis and presentation. Higher is better.'},
  {key:'hallucination', label:'Hallucination', unit:'Rate · %', detail:'AA-Omniscience v1.1 measures the share of incorrect answers among incorrect, partial and unattempted answers. Correct answers are excluded. Lower is better.'},
  {key:'cost', label:'Cost / task', unit:'USD', detail:'Weighted average cost of one Intelligence Index task at AA reference rates. This figure is independent of Esquisse pricing. Lower is better.'},
  {key:'minutes', label:'Time / task', unit:'Minutes', detail:'AA estimates average time per Intelligence Index task from output tokens and measured throughput. Lower is faster.'},
  {key:'tokens', label:'Output / task', unit:'Tokens', detail:'Weighted average output tokens per Intelligence Index task, including reasoning and the final answer.'},
  {key:'speed', label:'Speed', unit:'Tokens / sec', high:true, detail:'AA averages output speed over five days per endpoint. It reports the reference endpoint or the median across providers. Speed in Playground may vary.'}
]
const models = catalogModels.map(model => ({...model, values:benchmarks[model.id]}))
const maxima = new Map(columns.map(({key}) => [
  key, key === 'name' ? 0 : Math.max(0,...models.map(m => m.values?.[key] ?? 0))
]))

function format(metric:Metric, n:number) {
  switch (metric) {
    case 'agentic': return Math.round(n).toLocaleString('en-US')
    case 'hallucination': return n.toFixed(1)+'%'
    case 'cost': return <Money cents={n*100} original={'$'+n.toFixed(n < 0.1 ? 3 : 2)}/>
    case 'minutes': return <>{n.toFixed(1)}<small> <Label text="min"/></small></>
    case 'speed': return <>{n.toFixed(1)}<small> t/s</small></>
    case 'tokens': return (n/1000).toFixed(1)+'k'
    default: return n.toFixed(1)
  }
}

function SortHeading({column, direction, sort}:{
  column:typeof columns[number]; direction?:Direction; sort:(direction:Direction)=>void
}) {
  const fx=useDisplay()
  const unit=column.key==='cost'?fx.code:column.unit
  const [tip, setTip] = useState<{x:number;y:number} | null>(null)
  useEffect(() => {
    if (!tip) return
    const hide = () => setTip(null)
    const dismiss = (event:KeyboardEvent) => { if (event.key === 'Escape') hide() }
    window.addEventListener('keydown',dismiss)
    window.addEventListener('scroll',hide,true)
    window.addEventListener('resize',hide)
    return () => {
      window.removeEventListener('keydown',dismiss)
      window.removeEventListener('scroll',hide,true)
      window.removeEventListener('resize',hide)
    }
  },[tip])
  function show(button:HTMLButtonElement) {
    const rect = button.getBoundingClientRect()
    setTip({x:Math.max(12, Math.min(window.innerWidth-268, rect.left+rect.width/2-128)), y:rect.bottom+10})
  }
  const next = direction ? direction === 'ascending' ? 'descending' : 'ascending' : column.high ? 'descending' : 'ascending'
  return <th scope="col" aria-sort={direction ?? 'none'}>
    <button type="button" aria-label={column.label} aria-description={unit+'. '+column.detail} onClick={() => {sort(next);setTip(null)}}
      onMouseEnter={e => show(e.currentTarget)} onMouseLeave={() => setTip(null)}
      onFocus={e => show(e.currentTarget)} onBlur={() => setTip(null)}>
      <span>{column.label}<svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d={direction ? 'M8 2v12m-5-5 5 5 5-5' : 'm5 5 3-3 3 3m-6 6 3 3 3-3'}/>
      </svg></span>
    </button>
    {tip && <span className="llm-tip" role="tooltip" style={{left:tip.x,top:tip.y}}><strong>{unit}</strong>{column.detail}</span>}
  </th>
}

export function LanguageCatalog() {
  const ui=useCopy()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<{column:Column; direction:Direction}>({column:'score',direction:'descending'})
  const [selection, setSelection] = useState<string[]>([])
  const needle = query.trim().toLowerCase()
  const rows = models.filter(m => [m.name,m.provider,m.effort].join(' ').toLowerCase().includes(needle))
    .sort((a,b) => {
      const key = sort.column
      const sign = sort.direction === 'ascending' ? 1 : -1
      if (key === 'name') return sign * a.name.localeCompare(b.name,'en')
      const x = a.values?.[key], y = b.values?.[key]
      if (x == null || y == null) return Number(x == null) - Number(y == null)
      return sign * (x-y)
    })

  function toggle(id:string) {
    setSelection(ids => ids.includes(id) ? ids.filter(item => item !== id) : ids.length < 2 ? [...ids,id] : ids)
  }

  return <section className="llm-catalog" aria-label={ui("Language model catalog")}>
    <header className="llm-toolbar">
      <div>
        <div className="llm-title"><h1>{ui("Model")} <span>{ui("Catalog")}</span></h1>
          <span role="status">{needle ? rows.length+' of ' : ''}{models.length} {ui("models")}</span>
        </div>
        <p>{ui("All benchmarks by")} <a href={snapshot.source} target="_blank" rel="noreferrer">{ui("Artificial Analysis ↗")}</a>
          <span>{ui("Index v")}{snapshot.version} · <time dateTime={snapshot.date}>{date}</time></span>
        </p>
      </div>
      <label className="llm-search"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 4.7 4.7"/></svg>
        <input type="search" aria-label={ui("Find a model")} placeholder={ui("Search models or providers")} value={query} onChange={e => setQuery(e.target.value)}/>
      </label>
    </header>
    <div className="llm-sheet" role="region" aria-label={ui("Artificial Analysis benchmarks")} tabIndex={0}>
      <table aria-label={ui("Language models")}>
        <thead><tr>{columns.map(column => <SortHeading key={column.key} column={column}
          direction={sort.column===column.key ? sort.direction : undefined}
          sort={direction => setSort({column:column.key,direction})}/>)}
          <th scope="col" aria-label={ui("Playground")}/>
        </tr></thead>
        <tbody>{rows.map(model => <tr key={model.id}>
          <th scope="row"><label className="llm-identity">
            <input type="checkbox" checked={selection.includes(model.id)}
              disabled={selection.length === 2 && !selection.includes(model.id)} aria-label={'Compare '+model.name} onChange={() => toggle(model.id)}/>
            <ProviderMark icon={model.icon}/>
            <span>{model.name}<small>{[model.provider,model.effort].filter(Boolean).join(' · ')}</small></span>
          </label></th>
          {columns.map(({key}) => {
            if (key === 'name') return null
            const value = model.values?.[key]
            if (value == null) return <td key={key} className="llm-missing" title={ui("Unavailable from Artificial Analysis")}>—</td>
            const max = maxima.get(key)!
            const label = format(key,value)
            return <td key={key} data-value={value} data-active={key===sort.column}>
              {key === 'score' ? <a href={model.source} target="_blank" rel="noreferrer" aria-label={model.name+' on Artificial Analysis, '+label}>{label}</a> : label}
              {key === sort.column && <span className="llm-meter" aria-hidden="true"><i style={{width:(max ? 100*value/max : 0)+'%'}}/></span>}
            </td>
          })}
          <td><a className="llm-try" href={playgroundUrl(model.id)} aria-label={'Try '+model.name} title={ui("Open in Playground")}>
            <span>{ui("Try")}</span><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12 12 4M4 4h8v8"/></svg>
          </a></td>
        </tr>)}</tbody>
      </table>
      {!rows.length && <div className="llm-empty"><strong>{ui("No matching models")}</strong><button onClick={() => setQuery('')}>{ui("Clear search")}</button></div>}
    </div>
    {!selection.length && <p className="llm-note">{ui("Task costs are Artificial Analysis benchmark averages. A dash means no data for this variant.")}</p>}
    {selection.length > 0 && <div className="llm-compare" aria-label={ui("Selected models")}>
      {selection.map(id => {const model = models.find(m => m.id === id)!
        return <button key={id} onClick={() => toggle(id)} aria-label={'Remove '+model.name}>{model.name} ×</button>
      })}
      {selection.length === 2 ? <a href={playgroundUrl(selection[0], selection[1])}>{ui("Compare in Playground")}</a> : <span>{ui("Select one more model to compare.")}</span>}
    </div>}
  </section>
}
