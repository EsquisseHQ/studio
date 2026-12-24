'use client'
import { useCopy } from '../i18n'

import { useId, useRef } from 'react'

import type {Effort} from '../../lib/reasoning'

export function EffortPicker({value, model, levels, initial, change}:{
  value:Effort; model:string; levels:readonly Effort[]; initial:Effort; change:(value:Effort)=>void
}) {
  const ui=useCopy()
  const id = useId()
  const slider = useRef<HTMLInputElement>(null)
  const index = levels.indexOf(value)
  const fraction = index / (levels.length - 1)

  return <>
    <button className="regie-picker regie-effort-trigger" type="button" title={ui("Reasoning effort")}
      aria-label={'Reasoning effort: '+value} aria-haspopup="dialog" popoverTarget={id}>
      <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
        {[4,7,10,13].map((h,i)=><rect key={h} x={1+i*3.8} y={14.5-h} rx="1" width="2.3" height={h}
          opacity={value!=='Off'&&i<=Math.round(fraction*3)?1:.28}/>)}
      </svg>{value}
    </button>
    <div id={id} className="regie-effort-panel" popover="auto" role="dialog" aria-label={ui("Reasoning effort")}
      onToggle={event=>{if (event.newState==='open') slider.current?.focus({preventScroll:true})}}>
      <header>
        <div><strong>{value}</strong><small>{model}</small></div>
        <button type="button" className="regie-effort-reset" aria-label={ui("Reset reasoning effort")} title={'Reset to '+initial}
          onClick={()=>{change(initial); slider.current?.focus()}}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5v5h5M4.6 9a8 8 0 1 1-.2 5"/></svg>
        </button>
      </header>
      <div className="regie-effort-track">
        <div className="regie-effort-fill" style={{width:`calc(${fraction*100}% + ${(0.5-fraction)*24}px)`}}/>
        <div className="regie-effort-stops" aria-hidden="true">{levels.map(level=><i key={level}/>)}</div>
        <input ref={slider} type="range" min={0} max={levels.length-1} step={1} value={index}
          aria-label={ui("Reasoning effort")} aria-valuetext={value} onChange={event=>change(levels[event.currentTarget.valueAsNumber])}/>
      </div>
      <div className="regie-effort-labels">
        {levels.map(level=><button type="button" key={level} tabIndex={-1} aria-pressed={value===level} aria-label={level}
          onClick={()=>{change(level);slider.current?.focus({preventScroll:true})}}>
          {level==='Extra high'?ui("XHigh"):level==='Medium'?ui("Med"):level==='Minimal'?ui("Min"):level}
        </button>)}
      </div>
    </div>
  </>
}
