'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './studio-provider.css'

// Illustrative costs in cents. These never enter the Studio quote or payment paths.
const samples = {
  image: ['WaveSpeed', 8], video: ['WaveSpeed', 80], audio: ['fal', 16],
  chat: ['OpenRouter', 8], battle: ['OpenRouter', 16],
} as const
const markup = 12.5
const usd = (cents:number) => '$' + (cents / 100).toFixed(2)

function position(panel:HTMLElement, trigger:HTMLElement) {
  const {right,top,bottom} = trigger.getBoundingClientRect()
  const {offsetWidth:w,offsetHeight:h} = panel
  const y = top > h+16 || top > innerHeight-bottom ? top-h-7 : bottom+7
  panel.style.left = Math.max(8,Math.min(right-w,innerWidth-w-8))+'px'
  panel.style.top = Math.max(8,Math.min(y,innerHeight-h-8))+'px'
}

function ProviderMark({demo}:{demo:boolean}) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {demo ? <path d="M3 9v6m4.5-10v14M12 2v20m4.5-16v12M21 9v6"/> :
      <path d="M3 7l9-5 9 5-9 5zm0 5 9 5 9-5M3 17l9 5 9-5"/>}
  </svg>
}

type Options = {price?:string; busy?:boolean; routing?:React.ReactNode; automatic?:string; manual?:()=>void}

export function useStudioProvider(kind:keyof typeof samples,count=1) {
  const [preview,select] = useState(false)
  const [anchor,setAnchor] = useState<HTMLButtonElement|null>(null)
  const [receipt,setReceipt] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()
  const [name,unit] = samples[kind]
  const base=unit*count
  const fee=base*markup/100
  const native = kind==='battle' ? 'OpenRouter' : 'Esquisse'

  useEffect(()=>{
    const node=panel.current
    if(!node || !anchor)return
    function align(){if(node?.matches(':popover-open') && anchor)position(node,anchor)}
    const observer=new ResizeObserver(align)
    observer.observe(node)
    observer.observe(anchor)
    window.addEventListener('resize',align)
    window.addEventListener('scroll',align,true)
    return ()=>{
      observer.disconnect()
      window.removeEventListener('resize',align)
      window.removeEventListener('scroll',align,true)
    }
  },[anchor])

  function choose(demo:boolean) {
    select(demo)
    setReceipt(false)
    panel.current?.hidePopover()
    anchor?.focus()
  }

  function picker({price,busy,routing,automatic,manual}:Options={}) {
    const label=preview?name:automatic || native
    return <div className="studio-provider">
      <span>Provider</span>
      <button className="provider-trigger" type="button" ref={setAnchor} disabled={busy}
        aria-label={'Provider: '+label+(preview?' demo':automatic && automatic!=='Auto'?' Auto':'')} aria-haspopup="dialog" popoverTarget={id}
        data-preview={preview} title="Provider" onClick={()=>setReceipt(false)}>
        <ProviderMark demo={preview}/>{label}{preview?<small>Demo</small>:automatic && automatic!=='Auto' && <small>Auto</small>}
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
      </button>
      {anchor && createPortal(<div ref={panel} id={id} role="dialog" aria-label="Choose provider"
        className="studio-provider-panel" popover="auto"
        onToggle={e=>{if(e.currentTarget.matches(':popover-open')){
          position(e.currentTarget,anchor)
          e.currentTarget.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true})
        }}}>
        <strong>Provider</strong>
        <button type="button" aria-pressed={!preview && !automatic} onClick={()=>{manual?.();choose(false)}}>
          <i><ProviderMark demo={false}/></i>
          <span>{native}<small>{kind==='battle'?'Direct connection':'Studio default'}</small></span>
          <b>{price}</b>
        </button>
        <button type="button" aria-pressed={preview} onClick={()=>choose(true)}>
          <i><ProviderMark demo/></i>
          <span>{name}<small>BYOK · Demo</small></span>
          <b>{usd(base+fee)}<small>Fee included</small></b>
        </button>
        {routing}
        {(!automatic || preview) && <div className="provider-breakdown" aria-live="polite">
          <strong>{receipt?'Simulated · No charge':'BYOK example'}</strong>
          <div>{name} credits <b>{usd(base)}</b></div>
          <div>Esquisse fee · {markup}% <b>{usd(fee)}</b></div>
          {receipt && <>
            <strong>Sample balances</strong>
            <div>{name}<b>$150.00 → {usd(15000-base)}</b></div>
            <div>Esquisse<b>$50.00 → {usd(5000-fee)}</b></div>
          </>}
          <small>Demo prices only · No live request</small>
        </div>}
        <a className="provider-manage" href="/more/api?view=providers" target="_blank" rel="noopener">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M3 7h5m4 0h9M3 17h9m4 0h5M8 4v6m8 4v6"/></svg>
          Manage providers
        </a>
      </div>,document.body)}
    </div>
  }

  function simulate(className:string) {
    return <button type="button" className={className+' provider-simulate'} aria-label="Simulate BYOK" onClick={()=>{
      setReceipt(true)
      panel.current?.showPopover()
    }}>Simulate <b>{usd(base+fee)}</b></button>
  }
  return {preview,picker,simulate,reset:()=>select(false)}
}
