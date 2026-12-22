'use client'

import { useId, useRef } from 'react'
import { catalogModels } from '../../lib/language-models'
import type { Contender } from './battle-provider'

const columns = [['input', 'Input'], ['output', 'Output'], ['cacheRead', 'Cache read']] as const
const currency = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', maximumFractionDigits:6})
const autoPreview = {input:2.50, output:10, cacheRead:0.25}
export const rateUnit = 'USD / 1M tokens'

function prices(modelId:string,live?:Contender['rates']) {
  const rates = live??(modelId === 'auto' ? autoPreview : catalogModels.find(model=>model.id===modelId))
  return columns.map(([key,label])=>{
    const value = rates?.[key]
    return {key,label,amount:value == null ? '—' : currency.format(value)}
  })
}

export function RateValues({modelId,live}:{modelId:string;live?:Contender['rates']}) {
  return <>{prices(modelId,live).map(({key,label,amount})=><span key={key}>{label} <b>{amount}</b></span>)}</>
}

export function ComposerRates({models}:{models:{id:string;name:string}[]}) {
  const estimate=models.some(m=>m.id==='auto')
  const hint=rateUnit+(estimate?' · Automatic pricing is estimated':'')
  if(models.length===1)return <div id="pg-send-rates" className="pg-send-rates pg-prices pg-inline-prices" role="group" aria-label={hint} title={hint}>
    {prices(models[0].id).map(({key,label,amount})=><span key={key} title={label+' · '+amount+' per 1M tokens'}>
      {key==='cacheRead'?'Cache':label} <b>{amount}</b>
    </span>)}
    <small>/ 1M{estimate?' est.':''}</small>
  </div>
  return <div id="pg-send-rates" className="pg-send-rates pg-prices" title={hint}>
    <table aria-label={rateUnit}>
      <tbody><tr>
        <th scope="col" className="pg-rate-unit">
          <span>{estimate?'Est. ':''}USD</span> / 1M <span className="pg-token-label">tokens</span>
        </th>
        {columns.map(([key,label])=><th key={key} scope="col" aria-label={label}>
          {key==='cacheRead'?'Cache':label}
        </th>)}
      </tr>
      {models.map(model=><tr className="pg-rate-row" key={model.id}>
        <th scope="row" className="pg-rate-model" title={model.name}>{model.name}</th>
        {prices(model.id).map(({key,label,amount})=><td key={key} title={label+' · '+amount+' per 1M tokens'}>{amount}</td>)}
      </tr>)}</tbody>
    </table>
  </div>
}

export function ModelPriceHint({model}:{model:Contender}) {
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
      <div>{rateUnit}</div><RateValues modelId={model.id} live={model.rates}/>
    </div>
  </div>
}
