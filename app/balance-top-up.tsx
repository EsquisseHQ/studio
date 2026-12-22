import { useEffect, useRef, useState } from 'react'
import { AccountIcon } from './account-icon'
import { Coin, currencies, CurrencyPicker, type Code } from './currency-picker'
import { falModels, falPrice } from '../lib/fal-models'
import { nanoFeeCents, nanoPrice } from '../lib/nano-routes'
import './balance-top-up.css'

const minimum = 5
const maximum = 10000
const quickAmounts = [1000, 100, 50, 25, 10]
function denomination(code:Code) {
  if (code==='USD') return '$US'
  if (code==='EUR') return '€'
  return code
}
const imageRates = [
  {model:'Nano Banana Pro', cents:nanoPrice('nano-rendergrid','1K') + nanoFeeCents},
  {model:falModels['seedream-5.5'].name, cents:falPrice('seedream-5.5','1K','1:1')}
]

function GenerationEstimates({dollars, fr}:{dollars:number; fr:boolean}) {
  return <span className="fund-estimates">{imageRates.map(({model,cents})=>{
    if (cents === null || cents <= 0) return null
    const count = Math.floor(Math.round(dollars * 100) / cents).toLocaleString(fr?'fr-FR':'en-US')
    return <small key={model}><AccountIcon name="check"/>{fr?'Jusqu’à':'Up to'} {count} images · {model} · 1K</small>
  })}</span>
}
const rateUrl = 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json'
// Units per USD from the same daily feed. Keep the date visible when offline.
const initialQuote = {
  date:'2026-12-08',
  rates:{ USD:1, EUR:0.92113579, BTC:0.000021023366, ETH:0.00069156464, SOL:0.016688649,
    KAS:34.83682257, XMR:0.0028838218, USDT:0.99968816 }
}

export function BalanceTopUp({fr, signedIn, close}:{fr:boolean; signedIn:boolean; close:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [currency, setCurrency] = useState<Code>('USD')
  const [selectedDollars, setSelectedDollars] = useState<number|null>(50)
  const [draft, setDraft] = useState<string|null>(null)
  const amountInput = useRef<HTMLInputElement>(null)
  const [purchase, setPurchase] = useState<number|null>(null)
  const [quote, setQuote] = useState(initialQuote)
  const locale = fr ? 'fr-FR' : 'en-US'
  const t = (en:string, french:string)=>fr ? french : en
  useEffect(()=>{
    dialog.current?.showModal()
    const controller = new AbortController()
    async function refresh() {
      try {
        const response = await fetch(rateUrl, {signal:controller.signal})
        if (!response.ok) return
        const data = await response.json()
        if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date) || data.date < initialQuote.date || !data.usd) return
        const rates = {...initialQuote.rates}
        for (const code of Object.keys(rates) as Code[]) {
          const value = data.usd[code.toLowerCase()]
          if (!Number.isFinite(value) || value <= 0) return
          rates[code] = value
        }
        setQuote({date:data.date, rates})
      } catch { /* The dated offline quote remains available. */ }
    }
    void refresh()
    return ()=>controller.abort()
  },[])

  function display(dollars:number, code:Code = currency) {
    const value = dollars * quote.rates[code]
    const digits = code==='USD' || code==='EUR' ? {maximumFractionDigits:2} : {maximumSignificantDigits:5}
    return value.toLocaleString(locale,digits)+' '+denomination(code)
  }
  function parseAmount(text:string) {
    const decimal = text.trim().replace(',','.')
    const isFiat = currency === 'USD' || currency === 'EUR'
    const valid = (isFiat ? /^\d*(?:\.\d{0,2})?$/ : /^\d*(?:\.\d{0,12})?$/).test(decimal)
    const cents = Math.round(Number(decimal) / quote.rates[currency] * 100)
    return valid && cents >= minimum * 100 && cents <= maximum * 100 ? cents / 100 : null
  }
  const amount = draft===null ? selectedDollars : parseAmount(draft)
  function selectAmount(dollars:number) {
    setDraft(null)
    setSelectedDollars(dollars)
  }
  return <dialog ref={dialog} className="balance-top-up" lang={fr?'fr':'en'} aria-labelledby="fund-title" onClose={close}>
    <button className="fund-close" type="button" aria-label={t('Close','Fermer')} onClick={()=>dialog.current?.close()}>×</button>
    <div className="fund-body">
      <header className="fund-title">
        <span className="fund-wallet"><AccountIcon name="wallet"/></span>
        <h2 id="fund-title">{t('Top up your balance','Recharger ton solde')}</h2>
      </header>
      <CurrencyPicker value={currency} language={fr?'fr':'en'} change={code=>{setSelectedDollars(amount);setCurrency(code);setDraft(null);return true}}/>
      {currency!=='USD' && <p className="fund-rate">{t('Estimated amounts · Rate as of ','Montants estimés · Taux du ')}
        {new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(quote.date+'T00:00:00Z'))}</p>}
      <section className="fund-feature">
        <div className="fund-value">
            <label className="fund-custom">
              {t('Custom amount','Montant personnalisé')}
              <span className="fund-entry"><input ref={amountInput} type="text" inputMode="decimal" autoComplete="off"
                aria-label={t('Custom amount','Montant personnalisé')} aria-invalid={amount===null}
                aria-describedby={amount===null?'fund-denomination fund-bounds':'fund-denomination'}
                value={draft ?? (amount===null?'':(amount * quote.rates[currency]).toLocaleString(locale,{
                  useGrouping:false,maximumFractionDigits:currency==='EUR'||currency==='USD'?2:12
                }))} onChange={event=>setDraft(event.target.value)}
                onKeyDown={event=>{if(event.key==='Enter' && amount!==null) setPurchase(amount)}}/>
                <b id="fund-denomination">{denomination(currency)}</b></span>
            </label>
          {amount===null ? <small id="fund-bounds">{t('Enter an amount between','Saisis un montant entre')} {display(minimum)} {t('and','et')} {display(maximum)}.</small> : <>
            {currency!=='USD' && <small>{display(amount,'USD')}</small>}
            <GenerationEstimates dollars={amount} fr={fr}/>
          </>}
        </div>
          <input type="range" min={minimum} max={maximum} step="0.01" value={amount ?? minimum}
            aria-label={t('Top-up amount','Montant de la recharge')} aria-valuetext={display(amount ?? minimum)}
            onChange={event=>selectAmount(Number(event.target.value))}/>
          <div className="fund-limits"><span>{display(minimum)}</span><span>{display(maximum)}</span></div>
        <button className="fund-primary" disabled={amount===null} onClick={()=>setPurchase(amount)}>
          {t('Purchase','Acheter')}</button>
      </section>
        <section className="fund-presets"><h3>{t('Quick amounts','Montants rapides')}</h3>
          {quickAmounts.map(dollars=><div key={dollars} className="fund-preset-row"><button onClick={()=>{
            selectAmount(dollars)
            amountInput.current?.focus()
            amountInput.current?.select()
          }}>
            <span className="fund-preset-detail">
            <strong>{display(dollars)}</strong>
            {currency!=='USD' && <small>{display(dollars,'USD')}</small>}
            <GenerationEstimates dollars={dollars} fr={fr}/>
            </span>
          </button><button className="fund-buy" aria-label={t('Purchase ','Acheter ')+display(dollars)} onClick={()=>setPurchase(dollars)}>{t('Purchase','Acheter')}</button></div>)}
        </section>
    </div>
    {purchase!==null && <PurchaseDialog dollars={purchase} display={display} currency={currency} signedIn={signedIn} fr={fr} close={()=>setPurchase(null)}/>}
  </dialog>
}

const cryptoCodes = ['BTC','ETH','SOL','KAS','XMR','USDT'] as const
type CryptoCode = typeof cryptoCodes[number]

function PurchaseDialog({dollars, display, currency, signedIn, fr, close}:{
  dollars:number; display:(amount:number, code?:Code)=>string; currency:Code; signedIn:boolean; fr:boolean; close:()=>void
}) {
  const modal = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const changeButton = useRef<HTMLButtonElement>(null)
  const [stage, setStage] = useState<'review'|'methods'|'receipt'>('review')
  const [method, setMethod] = useState<'card'|CryptoCode>('card')
  const [savedCard, setSavedCard] = useState(false)
  const [format] = useState(()=>display)
  const t = (en:string, french:string)=>fr ? french : en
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
        <div className="pay-total"><dt>Total</dt><dd>{format(total,'USD')}</dd></div>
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
