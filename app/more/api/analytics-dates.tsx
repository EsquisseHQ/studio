'use client'
import { useCopy } from '../../i18n'
import { useEffect, useRef, useState } from 'react'
import { Icon } from './api-icon'

export type Period = {start:string; end:string}
export const dayMs = 86400000
export function dateLabel(iso:string, options:Intl.DateTimeFormatOptions = {month:'short',day:'numeric',year:'numeric'}) {
  return new Date(iso).toLocaleDateString('en-US',{...options,timeZone:'UTC'})
}
const isoDay = (ms:number) => new Date(ms).toISOString().slice(0,10)

export function DatePicker({period,today,apply,presetLabel,selectPreset}:{period:Period;today:string;apply:(value:Period)=>void;
  presetLabel?:string;selectPreset?:(value:'month'|'today')=>void}) {
  const ui=useCopy()
  const [open,setOpen] = useState(false)
  const [menu,setMenu] = useState(false)
  const [draft,setDraft] = useState(period)
  const [month,setMonth] = useState(period.end.slice(0,7))
  const [pickEnd,setPickEnd] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const first = new Date(month+'-01T00:00:00Z')
  const monthStart = (offset:number) => Date.UTC(first.getUTCFullYear(), first.getUTCMonth()+offset, 1)
  const count = (monthStart(1)-first.getTime())/dayMs
  const valid = draft.start && draft.end && draft.start <= draft.end && draft.end <= today
  useEffect(()=>{
    if (!open) return
    const dismiss = (e:PointerEvent|FocusEvent) => {if (!root.current?.contains(e.target as Node)) setOpen(false)}
    document.addEventListener('pointerdown',dismiss)
    document.addEventListener('focusin',dismiss)
    return ()=>{document.removeEventListener('pointerdown',dismiss); document.removeEventListener('focusin',dismiss)}
  },[open])
  function choose(date:string) {
    if (!pickEnd) {setDraft({start:date,end:date}); setPickEnd(true)}
    else {setDraft({start:date < draft.start ? date : draft.start,end:date < draft.start ? draft.start : date}); setPickEnd(false)}
  }
  function close() {setOpen(false); trigger.current?.focus()}
  return <div className="ua-picker" ref={root} onKeyDown={e=>{if(e.key==='Escape') close()}}>
    <button ref={trigger} className="ua-button" aria-expanded={open} aria-haspopup="dialog" onClick={()=>{
      setDraft(period); setMonth(period.end.slice(0,7)); setPickEnd(false); setMenu(!!selectPreset); setOpen(!open)
    }}><Icon name="calendar"/>{presetLabel ?? 'Date'}</button>
    {open && menu && <div role="dialog" aria-label={ui("Reporting period")} className="ua-calendar ua-period-menu">
      <button onClick={()=>{selectPreset?.('month');close()}}>{ui("This month")}</button>
      <button onClick={()=>{selectPreset?.('today');close()}}>{ui("Today")}</button>
      <button onClick={()=>setMenu(false)}>{ui("Custom range")}</button>
    </div>}
    {open && !menu && <div role="dialog" aria-label={ui("Select date range")} className="ua-calendar">
      <header><strong>{dateLabel(first.toISOString(),{month:'long',year:'numeric'})}</strong>
        <button aria-label={ui("Previous month")} onClick={()=>setMonth(isoDay(monthStart(-1)).slice(0,7))}>‹</button>
        <button aria-label={ui("Next month")} disabled={month>=today.slice(0,7)} onClick={()=>setMonth(isoDay(monthStart(1)).slice(0,7))}>›</button></header>
      <div className="ua-days">{['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=><small key={d}>{d}</small>)}
        {Array.from({length:first.getUTCDay()},(_,i)=><span key={'blank'+i}/>)}
        {Array.from({length:count},(_,i)=>{
          const date=isoDay(first.getTime()+i*dayMs)
          return <button key={date} disabled={date>today} aria-label={dateLabel(date)} aria-pressed={date>=draft.start && date<=draft.end}
            className={date===draft.start || date===draft.end ? 'endpoint' : ''} onClick={()=>choose(date)}>{i+1}</button>
        })}</div>
      <div className="ua-fields">{(['start','end'] as const).map(key=><label key={key}>{key==='start'?ui("Start"):ui("End")}
        <input type="date" value={draft[key]} max={today} onChange={e=>{setDraft({...draft,[key]:e.target.value});setPickEnd(false)}}/></label>)}</div>
      <button className="ua-apply" disabled={!valid} onClick={()=>{apply(draft);close()}}>{ui("Apply range")}</button>
    </div>}
  </div>
}
