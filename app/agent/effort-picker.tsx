'use client'

import { useId, useRef } from 'react'

const levels = ['Low', 'Medium', 'High'] as const
export type Effort = typeof levels[number]
export const defaultEffort:Effort = 'Medium'

export function EffortPicker({value, model, change}:{
  value:Effort; model:string; change:(value:Effort)=>void
}) {
  const id = useId()
  const slider = useRef<HTMLInputElement>(null)
  const index = levels.indexOf(value)
  const fraction = index / (levels.length - 1)

  return <>
    <button className="regie-picker regie-effort-trigger" type="button" title="Reasoning effort"
      aria-label={'Reasoning effort: '+value} aria-haspopup="dialog" popoverTarget={id}>{value}</button>
    <div id={id} className="regie-effort-panel" popover="auto" role="dialog" aria-label="Reasoning effort"
      onToggle={event=>{if (event.newState==='open') slider.current?.focus({preventScroll:true})}}>
      <header>
        <div><strong>{value}</strong><small>{model}</small></div>
        <button type="button" className="regie-effort-reset" aria-label="Rétablir la sélection par défaut" title="Rétablir la sélection par défaut"
          onClick={()=>{change(defaultEffort); slider.current?.focus()}}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5v5h5M4.6 9a8 8 0 1 1-.2 5"/></svg>
        </button>
      </header>
      <div className="regie-effort-track">
        <div className="regie-effort-fill" style={{width:`calc(${fraction*100}% + ${(0.5-fraction)*24}px)`}}/>
        <div className="regie-effort-stops" aria-hidden="true">{levels.map(level=><i key={level}/>)}</div>
        <input ref={slider} type="range" min={0} max={levels.length-1} step={1} value={index}
          aria-label="Reasoning effort" aria-valuetext={value} onChange={event=>change(levels[event.currentTarget.valueAsNumber])}/>
      </div>
    </div>
  </>
}
