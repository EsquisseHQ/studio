'use client'

import { useId, useRef } from 'react'
import { catalogModels } from '../../lib/language-models'

const columns = [['input', 'Input'], ['output', 'Output'], ['cacheRead', 'Cache read']] as const
const currency = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', maximumFractionDigits:6})
const autoPreview = {input:2.50, output:10, cacheRead:0.25}
export const rateUnit = 'USD / 1M tokens'

export function RateValues({modelId}:{modelId:string}) {
  const rates = modelId === 'auto' ? autoPreview : catalogModels.find(model=>model.id===modelId)
  return <>{columns.map(([key,label])=>{
    const value = rates?.[key]
    return <span key={key}>{label} <b>{value == null ? '—' : currency.format(value)}</b></span>
  })}</>
}

export function ModelPriceHint({model}:{model:{id:string; name:string}}) {
  const id = useId()
  const tip = useRef<HTMLDivElement>(null)
  const anchor = '--price-' + id.replace(/[^\w-]/g, '')
  function show() { tip.current?.showPopover() }
  function hide() { tip.current?.hidePopover() }

  return <div className="pg-price-hint" onPointerLeave={e=>{if(e.pointerType==='mouse') hide()}}>
    <button type="button" className="pg-price-trigger" style={{anchorName:anchor}}
      aria-label={'Pricing for '+model.name} aria-describedby={id}
      onPointerEnter={e=>{if(e.pointerType==='mouse') show()}} onFocus={show} onBlur={hide} onClick={show}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
        <ellipse cx="9" cy="6" rx="6" ry="3"/><path d="M3 6v4c0 1.7 2.7 3 6 3m6-7v3M3 10v4c0 1.7 2.7 3 6 3"/>
        <ellipse cx="16" cy="13" rx="5" ry="2.7"/><path d="M11 13v4c0 1.5 2.2 2.7 5 2.7s5-1.2 5-2.7v-4"/>
      </svg>
    </button>
    <div ref={tip} id={id} role="tooltip" popover="auto" className="pg-price-tip" style={{positionAnchor:anchor}}>
      <div>{rateUnit}</div><RateValues modelId={model.id}/>
    </div>
  </div>
}
