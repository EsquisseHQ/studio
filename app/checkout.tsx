'use client'
import { useLanguage } from './language'
import { useCopy } from './i18n'

import { useRates } from './display-currency'
import { managedPrice } from '../lib/usage-pricing'
import { useEffect, useRef, useState } from 'react'
import { AccountIcon } from './account-icon'
import { Coin, currencies, type Code } from './currency-picker'
import { falModels, falPrice } from '../lib/fal-models'
import { nanoPrice } from '../lib/nano-routes'
import './balance-top-up.css'

export { minimum, maximum, topUpAmounts } from '../lib/usage-pricing'
export function denomination(code:Code) {
  if (code==='USD') return '$US'
  if (code==='EUR') return '€'
  return code
}
export function imageCount(dollars:number,cents:number) {
  return Math.floor(Math.round(dollars * 10000) / Math.round(cents * 100))
}
export const imageRates = [
  {model:'Nano Banana Pro', icon:'/model-creators/google.svg', cents:managedPrice(nanoPrice('nano-rendergrid','1K'))},
  {model:falModels['seedream-5.5'].name, icon:'/model-creators/bytedance.svg', cents:managedPrice(falPrice('seedream-5.5','1K','1:1')!)}
]

export function useTopUpCurrency(fr:boolean,currency:Code) {
  const quote=useRates(true)
  const locale=useLanguage()
  function display(dollars:number, code:Code = currency) {
    const value = dollars * quote.rates[code]
    const digits = code==='USD' || code==='EUR' ? {maximumFractionDigits:2} : {maximumSignificantDigits:5}
    return value.toLocaleString(locale,digits)+' '+denomination(code)
  }
  return {quote,display}
}

const cryptoCodes = ['BTC','ETH','SOL','KAS','XMR','USDT'] as const
type CryptoCode = typeof cryptoCodes[number]

export function PurchaseDialog({dollars, display, currency, signedIn, fr, close}:{
  dollars:number; display:(amount:number, code?:Code)=>string; currency:Code; signedIn:boolean; fr:boolean; close:()=>void
}) {
  const ui=useCopy()
  const modal = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const changeButton = useRef<HTMLButtonElement>(null)
  const [stage, setStage] = useState<'review'|'methods'|'receipt'>('review')
  const [method, setMethod] = useState<'card'|CryptoCode>('card')
  const [savedCard, setSavedCard] = useState(false)
  const [format] = useState(()=>display)
  const t = useCopy()
  const subtotalCents = Math.round(dollars * 100)
  const demoVatPercent = 20
  const vatCents = Math.round(subtotalCents * demoVatPercent / 100)
  const total = (subtotalCents + vatCents) / 100
  const cardName = savedCard ? t('Test card •••• 4242','Carte test •••• 4242') : t('Bank card','Carte bancaire')
  const methodName = method==='card' ? cardName : currencies[method].name
  const paymentTotal = format(total, method==='card'?'USD':method)
  useEffect(()=>{
    modal.current?.showModal()
    if (!signedIn) return
    const controller = new AbortController()
    fetch('/api/account/billing',{signal:controller.signal,cache:'no-store'})
      .then(async response=>{if(response.ok) setSavedCard((await response.json()).demoCard===true)})
      .catch(()=>{/* The generic card option is always available in the simulation. */})
    return ()=>controller.abort()
  },[signedIn])
  useEffect(()=>{title.current?.focus()},[stage])
  function backToReview() {
    setStage('review')
    requestAnimationFrame(()=>changeButton.current?.focus())
  }
  return <dialog ref={modal} className="fund-checkout" aria-labelledby="purchase-title"
    onCancel={event=>{if(stage==='methods'){event.preventDefault();backToReview()}}}
    onClose={event=>{event.stopPropagation();close()}}>
    <button className="fund-close" type="button" aria-label={t('Close checkout','Fermer le paiement')} onClick={()=>modal.current?.close()}>×</button>
    {stage==='methods' ? <>
      <header className="pay-heading">
        <button type="button" aria-label={t('Back','Retour')} onClick={backToReview}><AccountIcon name="chevron"/></button>
        <h2 ref={title} tabIndex={-1} id="purchase-title">{t('Payment method','Moyen de paiement')}</h2>
      </header>
      <h3 className="pay-group-title">{t('Cards','Cartes')}</h3>
      <div className="pay-options">
        <button type="button" aria-pressed={method==='card'} onClick={()=>{setMethod('card');backToReview()}}>
          <span className="pay-card-icon"><AccountIcon name="card"/></span>
          <span><strong>{cardName}</strong><small>{savedCard?t('Saved in Billing','Enregistrée dans la facturation'):t('Test payment in US dollars','Paiement test en dollars US')}</small></span>
          {method==='card' && <AccountIcon name="check"/>}
        </button>
      </div>
      <h3 className="pay-group-title">{t('Cryptocurrency','Cryptomonnaies')}</h3>
      <div className="pay-options">{cryptoCodes.map(code=>
        <button key={code} type="button" aria-pressed={method===code} onClick={()=>{setMethod(code);backToReview()}}>
          <Coin code={code}/><span><strong>{currencies[code].name}</strong><small>{code}</small></span>
          {method===code && <AccountIcon name="check"/>}
        </button>)}</div>
    </> : <>
      <span className="fund-wallet"><AccountIcon name={stage==='receipt'?'check':'wallet'}/></span>
      <h2 id="purchase-title" tabIndex={-1} ref={title}>{stage==='receipt'?t('Test purchase complete','Achat test terminé'):t('Review purchase','Récapitulatif de l’achat')}</h2>
      <dl className="pay-ledger">
        <div><dt>{t('Balance top-up','Recharge du solde')}</dt><dd>{format(dollars,'USD')}</dd></div>
        <div><dt>{t('Estimated VAT','TVA estimée')} <small>{t('Mainland France','France métropolitaine')} · {demoVatPercent} %</small></dt><dd>{format(vatCents/100,'USD')}</dd></div>
        <div className="pay-total"><dt>{ui("Total")}</dt><dd>{format(total,'USD')}</dd></div>
        {(method!=='card' || currency!=='USD') && <div><dt>{t('Estimated equivalent','Équivalent estimé')}</dt><dd>{format(total,method==='card'?currency:method)}</dd></div>}
      </dl>
      <div className="pay-selection">
        {method==='card'?<span className="pay-card-icon"><AccountIcon name="card"/></span>:<Coin code={method}/>}
        <span><small>{t('Payment method','Moyen de paiement')}</small><strong>{methodName}</strong></span>
        {stage==='review' && <button type="button" ref={changeButton} onClick={()=>setStage('methods')}>{t('Change','Modifier')}</button>}
      </div>
      {stage==='receipt' ? <p role="status">{t('Simulation complete. No payment was collected.','Simulation terminée. Aucun paiement encaissé.')}</p> :
        <p>{t('Test checkout. No funds will be collected.','Simulation de paiement. Aucun montant ne sera débité.')}</p>}
      <button type="button" className="fund-primary" onClick={()=>stage==='receipt'?modal.current?.close():setStage('receipt')}>
        {stage==='receipt'?t('Done','Terminer'):t('Confirm test purchase','Confirmer l’achat test')+' · '+paymentTotal}</button>
    </>}
  </dialog>
}
