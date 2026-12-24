'use client'
import { useCopy } from '../../i18n'
import { Money } from '../../display-currency'
import { useEffect, useRef, useState } from 'react'
import { minimum, maximum, topUpAmounts } from '../../../lib/usage-pricing'
import { Icon } from './api-icon'

export function TopUp({balance}:{balance:number|null}) {
  const ui=useCopy()
  const [open,setOpen]=useState(false)
  return <><button className="api-top-up" title={ui("Top up")} aria-label={ui("Top up")} type="button" aria-haspopup="dialog" onClick={()=>setOpen(true)}><Icon name="wallet"/><span>{ui("Top up")}</span></button>
    {open && <CreditPreview mode="funds" balance={balance} close={()=>setOpen(false)}/>}</>
}

export function CreditPreview({mode,balance,close}:{mode:'funds'|'auto';balance:number|null;close:()=>void}) {
  const ui=useCopy()
  const dialog=useRef<HTMLDialogElement>(null)
  const [amount,setAmount]=useState(mode==='auto'?'20':'5')
  const [enabled,setEnabled]=useState(false)
  const [threshold,setThreshold]=useState('10')
  const [preview,setPreview]=useState(false)
  const cents=Math.round(Number(amount)*100)
  const valid=/^\d+(?:\.\d{1,2})?$/.test(amount) && Number.isSafeInteger(cents) && cents >= minimum * 100 && cents <= maximum * 100
  useEffect(()=>{dialog.current?.showModal()},[])
  return <dialog ref={dialog} onClose={close} className="ua-credit" aria-labelledby="ua-credit-title"
    onClick={e=>{if(e.target===dialog.current) dialog.current.close()}}>
    <header><h2 id="ua-credit-title">{mode==='auto'?(ui('Auto top-up','Recharge automatique')):preview?ui("Top-up preview"):ui("Add funds")}</h2><button aria-label={ui('Close','Fermer')} onClick={close}>×</button></header>
    {preview ? <><div className="ua-credit-fields ua-topup-result"><span>{ui("Top-up amount")}</span><strong><Money cents={cents}/></strong>
      {balance!==null && <p>{ui("Projected balance")} <b><Money cents={balance+cents}/></b></p>}</div>
      <p>{ui("Preview only. Your balance has not changed.")}</p>
      <footer><button className="ua-button" onClick={()=>setPreview(false)}>{ui("Back")}</button><button className="ua-button" onClick={close}>{ui("Done")}</button></footer></> : <>
    <div className="ua-credit-fields">
    {mode==='auto' && <><label className="ua-switch">{ui('Preview rule','Simuler la recharge')}<input type="checkbox" role="switch" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/></label>
      <label>{ui('Balance threshold (USD)','Seuil du solde (USD)')}<input type="number" min="0" disabled={!enabled} value={threshold} onChange={e=>setThreshold(e.target.value)}/></label></>}
    <label>{mode==='funds'?ui("Amount (USD)"):ui('Top-up amount (USD)','Montant à ajouter (USD)')}<input type="number" min={minimum} max={maximum} step=".01" disabled={mode==='auto' && !enabled} value={amount} onChange={e=>setAmount(e.target.value)}/></label>
    {mode==='funds' && <small className="ua-minimum">{ui("Minimum $")}{minimum}</small>}
    {mode==='funds' && <div className="ua-presets">{[...topUpAmounts,1000].map(n=><button key={n} aria-pressed={Number(amount)===n} onClick={()=>setAmount(String(n))}>${n.toLocaleString('en-US')}</button>)}</div>}
    </div>
    <p>{mode==='auto'?(ui('Preview a top-up rule. Automatic payments are unavailable in the pilot.','Simulation uniquement. Aucun paiement automatique ne sera effectué.')):ui("Preview your balance after a top-up. API credit is issued by the pilot operator.")}</p>
    {!valid && <small role="alert">{ui('Amount between','Montant entre')} ${minimum} {ui('and','et')} ${maximum}.</small>}
    {mode==='auto' && enabled && valid && threshold!=='' && Number(threshold)>=0 && <p>{ui('At ','À ')}<Money cents={100*Number(threshold)}/>{ui(', add ',', ajouter ')}<Money cents={100*Number(amount)}/>.</p>}
    <footer><button className="ua-button" onClick={close}>{mode==='funds'?ui("Cancel"):ui('Done','Terminer')}</button>
      {mode==='funds' && <button className="ua-button ua-review" disabled={!valid} onClick={()=>setPreview(true)}>{ui("Preview")}{valid?<> <Money cents={cents}/></>:''}</button>}</footer></>}
  </dialog>
}
