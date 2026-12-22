'use client'
import { useEffect, useRef, useState } from 'react'
import { money } from '../../../lib/types'
import { Icon } from './api-icon'

export function TopUp({balance}:{balance:number|null}) {
  const [open,setOpen]=useState(false)
  return <><button className="api-top-up" title="Top up" aria-label="Top up" type="button" aria-haspopup="dialog" onClick={()=>setOpen(true)}><Icon name="wallet"/><span>Top up</span></button>
    {open && <CreditPreview mode="funds" balance={balance} close={()=>setOpen(false)}/>}</>
}

export function CreditPreview({mode,balance,close}:{mode:'funds'|'auto';balance:number|null;close:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null)
  const [amount,setAmount]=useState(mode==='auto'?'20':'5')
  const [enabled,setEnabled]=useState(false)
  const [threshold,setThreshold]=useState('10')
  const [preview,setPreview]=useState(false)
  const cents=Math.round(Number(amount)*100)
  const valid=/^\d+(?:\.\d{1,2})?$/.test(amount) && Number.isSafeInteger(cents) && cents >= (mode==='auto'?1:500)
  useEffect(()=>{dialog.current?.showModal()},[])
  return <dialog ref={dialog} onClose={close} className="ua-credit" aria-labelledby="ua-credit-title"
    onClick={e=>{if(e.target===dialog.current) dialog.current.close()}}>
    <header><h2 id="ua-credit-title">{mode==='auto'?'Auto top-up':preview?'Top-up preview':'Add funds'}</h2><button aria-label="Close" onClick={close}>×</button></header>
    {preview ? <><div className="ua-credit-fields ua-topup-result"><span>Top-up amount</span><strong>{money(cents,'USD')}</strong>
      {balance!==null && <p>Projected balance <b>{money(balance+cents,'USD')}</b></p>}</div>
      <p>Preview only. Your balance has not changed.</p>
      <footer><button className="ua-button" onClick={()=>setPreview(false)}>Back</button><button className="ua-button" onClick={close}>Done</button></footer></> : <>
    <div className="ua-credit-fields">
    {mode==='auto' && <><label className="ua-switch">Preview rule<input type="checkbox" role="switch" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/></label>
      <label>Balance threshold (USD)<input type="number" min="0" disabled={!enabled} value={threshold} onChange={e=>setThreshold(e.target.value)}/></label></>}
    <label>{mode==='funds'?'Amount (USD)':'Top-up amount (USD)'}<input type="number" min={mode==='funds'?5:.01} step=".01" disabled={mode==='auto' && !enabled} value={amount} onChange={e=>setAmount(e.target.value)}/></label>
    {mode==='funds' && <small className="ua-minimum">Minimum $5</small>}
    {mode==='funds' && <div className="ua-presets">{[5,100,200,500,1000].map(n=><button key={n} aria-pressed={Number(amount)===n} onClick={()=>setAmount(String(n))}>${n.toLocaleString('en-US')}</button>)}</div>}
    </div>
    <p>{mode==='auto'?'Preview a top-up rule. Automatic payments are unavailable in the pilot.':'Preview your balance after a top-up. API credit is issued by the pilot operator.'}</p>
    {mode==='auto' && enabled && valid && threshold!=='' && Number(threshold)>=0 && <p>At {money(100*Number(threshold),'USD')}, add {money(100*Number(amount),'USD')}.</p>}
    <footer><button className="ua-button" onClick={close}>{mode==='funds'?'Cancel':'Done'}</button>
      {mode==='funds' && <button className="ua-button ua-review" disabled={!valid} onClick={()=>setPreview(true)}>Preview{valid?' '+money(cents,'USD'):''}</button>}</footer></>}
  </dialog>
}
