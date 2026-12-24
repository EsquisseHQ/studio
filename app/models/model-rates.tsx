'use client'
import { useCopy } from '../i18n'

import { useDisplay } from '../display-currency'
import { useId, useRef, useState } from 'react'
import { catalogModels } from '../../lib/language-models'
import type { Contender } from './battle-provider'

const columns = [['input', 'Input'], ['output', 'Output'], ['cacheRead', 'Cache read']] as const
const currency = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', maximumFractionDigits:6})
const autoPreview = {input:2.50, output:10, cacheRead:0.25}


function prices(fx:ReturnType<typeof useDisplay>,modelId:string,live?:Contender['rates']) {
  const rates = live??(modelId === 'auto' ? autoPreview : catalogModels.find(model=>model.id===modelId))
  return columns.map(([key,label])=>{
    const value = rates?.[key]
    return {key,label,amount:value == null ? '—' : fx.text(value,currency.format(value)),original:value==null||!fx.converted?undefined:fx.title(value)}
  })
}

export function RateValues({modelId,live}:{modelId:string;live?:Contender['rates']}) {
  const fx=useDisplay()
  return <>{prices(fx,modelId,live).map(({key,label,amount,original})=><span key={key}>{label} <b title={original}>{amount}</b></span>)}</>
}

const rateIcons = {
  input:'M8 2v10m-4-4 4 4 4-4M2 14h12',
  output:'M8 12V2M4 6l4-4 4 4M2 14h12',
  cacheRead:'M2 4a6 2 0 1 0 12 0 6 2 0 1 0-12 0v8c0 2.7 12 2.7 12 0V4M2 8c0 2.7 12 2.7 12 0'
}

function CompactRates({modelId,hint}:{modelId:string;hint:string}) {
  const ui=useCopy()
  const fx=useDisplay()
  const values=prices(fx,modelId)
  const estimate=modelId==='auto'
  const tip=useRef<HTMLDivElement>(null)
  const [active,setActive]=useState<string>()
  const show=()=>tip.current?.showPopover()
  const hide=()=>tip.current?.hidePopover()
  return <div id="pg-send-rates" className="pg-send-rates pg-prices pg-inline-prices" role="group"
    tabIndex={0} aria-label={hint} aria-describedby="pg-token-tooltip"
    onPointerEnter={e=>{if(e.pointerType!=='touch')show()}}
    onPointerLeave={e=>{
      if(e.pointerType==='touch')return
      setActive(undefined)
      if(!e.currentTarget.matches(':focus-visible'))hide()
    }}
    onFocus={show} onBlur={hide} onClick={show}>
    {values.map(({key,label,amount,original})=><span key={key} onPointerEnter={()=>setActive(key)}>
      <abbr aria-label={label}>{label[0]}</abbr> <b title={original}>{amount.replace(/\.00$/,'').replace(/ (BTC|ETH|XMR|KAS|SOL|USDT)$/,'')}</b>
    </span>)}
    <small onPointerEnter={()=>setActive(undefined)}>{fx.converted&&fx.code!=='EUR'?fx.code+' ':''}/1M{estimate?' est.':''}</small>
    <div ref={tip} id="pg-token-tooltip" className="pg-token-tip" role="tooltip" popover="hint">
      <div className="pg-token-card">
        <div className="pg-token-unit">{estimate?ui("Estimated rates"):ui("Model rates")} <em>{fx.code} / 1M tokens</em></div>
        {values.map(({key,label,amount,original})=><div key={key} className="pg-token-line" data-active={active===key}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor"
            strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={rateIcons[key]}/>
          </svg>
          {label}<strong title={original}>{amount}</strong>
        </div>)}
      </div>
    </div>
  </div>
}

export function ComposerRates({models,compact=false}:{compact?:boolean;models:{id:string;name:string}[]}) {
  const ui=useCopy()
  const id=compact?'pg-send-rates':undefined
  const estimate=models.some(m=>m.id==='auto')
  const fx=useDisplay()
  const rateUnit=fx.code+' / 1M tokens'
  const hint=rateUnit+(estimate?' · Automatic pricing is estimated':'')
  if(compact && models.length===1)return <CompactRates modelId={models[0].id} hint={hint}/>
  if(models.length===1)return <div className="pg-send-rates pg-prices pg-inline-prices" role="group" aria-label={hint}>
    {prices(fx,models[0].id).map(({key,label,amount,original})=><span key={key}>
      {key==='cacheRead'?ui("Cache"):label} <b title={original}>{amount}</b>
    </span>)}
    <small>/ 1M{estimate?' est.':''}</small>
  </div>
  return <div id={id} className="pg-send-rates pg-prices" title={hint}>
    <table aria-label={rateUnit}>
      <tbody><tr>
        <th scope="col" className="pg-rate-unit">
          <span>{estimate?ui("Est. ") :''}{fx.code}</span> / 1M <span className="pg-token-label">{ui("tokens")}</span>
        </th>
        {columns.map(([key,label])=><th key={key} scope="col" aria-label={label}>
          {key==='cacheRead'?ui("Cache"):label}
        </th>)}
      </tr>
      {models.map(model=><tr className="pg-rate-row" key={model.id}>
        <th scope="row" className="pg-rate-model" title={model.name}>{model.name}</th>
        {prices(fx,model.id).map(({key,label,amount,original})=><td key={key} title={original??label+' · '+amount+' per 1M tokens'}>{amount}</td>)}
      </tr>)}</tbody>
    </table>
  </div>
}

export function ModelPriceHint({model}:{model:Contender}) {
  const rateUnit=useDisplay().code+' / 1M tokens'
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
