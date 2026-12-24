import { Label } from '../i18n'
import { useState } from 'react'

export const periods = { today:'Today', week:'Last 7 days', month:'Last 30 days' } as const
export type Period = keyof typeof periods | {start:string; end:string}

export function dayKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-')
}

export function matchesPeriod(period: Period | undefined, timestamp: string | undefined, today: Date) {
  if (!period) return true
  if (!timestamp) return false
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return false
  const day = dayKey(date)
  if (typeof period === 'object') return day >= period.start && day <= period.end
  const start = new Date(today)
  start.setDate(start.getDate() - ({today:0,week:6,month:29}[period]))
  return day >= dayKey(start) && day <= dayKey(today)
}

export function periodLabel(period: Period) {
  if (typeof period === 'string') return periods[period]
  const short = (day:string) => new Date(day+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
  return period.start === period.end ? short(period.start) : short(period.start) + ' – ' + short(period.end)
}

export function GalleryDateFilter({period,change}: {period?:Period; change:(period?:Period)=>void}) {
  const today = new Date()
  const range = typeof period === 'object' ? period : undefined
  const [month,setMonth] = useState(() => {
    const date = range ? new Date(range.start+'T12:00:00') : today
    return new Date(date.getFullYear(),date.getMonth(),1)
  })
  const [start,setStart] = useState<string>()
  const year = month.getFullYear(), index = month.getMonth()
  const days = new Date(year,index+1,0).getDate()
  function chooseDay(day:string) {
    if (!start) { setStart(day); return }
    change(day < start ? {start:day,end:start} : {start,end:day})
    setStart(undefined)
  }
  return <>
    <div className="filter-surface">
      <h3><Label text="Date"/></h3>
      {([undefined,'today','week','month'] as const).map(value => <button key={value ?? 'all'} autoFocus={value === undefined} aria-pressed={!start && value === period}
        onClick={() => { setStart(undefined); change(value) }}>{value ? periods[value] : 'All time'}</button>)}
    </div>
    <div className="filter-surface filter-calendar">
      <h3 aria-live="polite">{start ? 'Choose end date' : 'Custom range'}</h3>
      <div className="calendar-month">
        <button aria-label="Previous month" onClick={() => setMonth(new Date(year,index-1,1))}>‹</button>
        <strong aria-live="polite">{month.toLocaleDateString('en-US',{month:'long',year:'numeric'})}</strong>
        <button aria-label="Next month" disabled={year === today.getFullYear() && index === today.getMonth()} onClick={() => setMonth(new Date(year,index+1,1))}>›</button>
      </div>
      <div className="calendar-days">
        {['S','M','T','W','T','F','S'].map((day,i) => <small aria-hidden="true" key={i}>{day}</small>)}
        {Array.from({length:Math.ceil((month.getDay()+days)/7)*7},(_,i) => {
          const date = new Date(year,index,i-month.getDay()+1)
          const key = dayKey(date)
          const selected = start ? key === start : !!range && key >= range.start && key <= range.end
          return <button key={key} disabled={date.getMonth() !== index || key > dayKey(today)}
            aria-label={key} aria-pressed={selected} aria-current={key === dayKey(today) ? 'date' : undefined}
            onClick={() => chooseDay(key)}>{date.getDate()}</button>
        })}
      </div>
    </div>
  </>
}
