'use client'
import { useLanguage } from './language'
import { useCopy } from './i18n'

import { useEffect, useRef, useState } from 'react'
import { useDisplay } from './display-currency'
import { AccountIcon } from './account-icon'
import { CurrencyPicker, type Code } from './currency-picker'
import { denomination, imageCount, imageRates, topUpAmounts, minimum, maximum, PurchaseDialog, useTopUpCurrency } from './checkout'


// A logarithmic track leaves room for small top-ups. Typed amounts and arrow keys keep cent precision.
const scale = Math.log(maximum/minimum)
const position = (dollars:number)=>100*Math.log(dollars/minimum)/scale
function trackAmount(percent:number) {
  const dollars=minimum*Math.exp(scale*percent/100)
  const step=dollars<100?1:dollars<1000?5:50
  return Math.round(dollars/step)*step
}

function GenerationEstimates({dollars,fr}:{dollars:number|null;fr:boolean}) {
  const locale=useLanguage()
  const ui=useCopy()
  return <section className="fund-estimates">
    <h3>{ui('Estimated generations','Générations estimées')}</h3>
    {imageRates.map(({model,cents,icon})=>{
      if (!cents || cents<0) return null
      const count=dollars===null?null:imageCount(dollars,cents).toLocaleString(locale)
      return <div key={model}>
        <img src={icon} alt="" width="17" height="17"/>
        <span>{model} <small>1K</small></span>
        <strong>{count===null?'—':ui('Up to {n} images').replace('{n}',count)}</strong>
      </div>
    })}
  </section>
}

export function BalanceTopUp({balance, fr, signedIn, close}:{balance?:number; fr:boolean; signedIn:boolean; close:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const fx=useDisplay()
  const [currency, setCurrency] = useState<Code>(fx.code)
  const [selectedDollars, setSelectedDollars] = useState<number|null>(50)
  const [draft, setDraft] = useState<string|null>(null)
  const [purchase, setPurchase] = useState<number|null>(null)
  const {quote,display}=useTopUpCurrency(fr,currency)
  const locale=useLanguage()
  const t=useCopy()
  useEffect(()=>{dialog.current?.showModal()},[])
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
  const fiat=currency==='USD'||currency==='EUR'
  const value=draft??(amount===null?'':(amount*quote.rates[currency]).toLocaleString(locale,{
    useGrouping:false,maximumFractionDigits:fiat?2:12
  }))
  const progress=position(amount??minimum)
  const usd=new Intl.NumberFormat(locale,{style:'currency',currency:'USD'})
  const quickAmounts=currency==='USD'?[...topUpAmounts,1000]:[minimum,...topUpAmounts,1000]
  const shortUSD=new Intl.NumberFormat(locale,{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol',maximumFractionDigits:0})
  const presetLabel=(dollars:number)=>currency==='USD'?shortUSD.format(dollars):display(dollars)
  const balanceLabel=(cents:number)=>currency==='USD'?usd.format(cents/100):'≈ '+display(cents/100)
  const after=balance==null||amount===null?null:balance+Math.round(amount*100)
  const title=t('Top up your balance','Recharger ton solde')
  return <dialog ref={dialog} className="balance-top-up"  aria-labelledby="fund-title" onClose={close}>
    <button className="fund-close" type="button" aria-label={t('Close','Fermer')} onClick={()=>dialog.current?.close()}>×</button>
    <header className="fund-title">
      <h2 id="fund-title">{title}</h2>
      <div className="fund-projection" data-long={!fiat}>
        <div>{t('Current balance','Solde actuel')}
          <strong title={balance==null?undefined:usd.format(balance/100)}>{balance==null?'—':balanceLabel(balance)}</strong>
        </div>
        <svg aria-hidden="true" width="22" height="16" viewBox="0 0 22 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M1 8h19m-6-6 6 6-6 6"/></svg>
        <div>{t('After top-up','Après recharge')}
          <strong title={after==null?undefined:usd.format(after/100)}>{after==null?'—':balanceLabel(after)}</strong>
        </div>
      </div>
    </header>
    <div className="fund-body">
      <div className="fund-value">
        <div className="fund-feature">
          <div className="fund-field">
            <label className="fund-entry">
              {t('Custom amount','Montant personnalisé')}
              <input type="text" inputMode="decimal" autoComplete="off" placeholder="0" maxLength={24}
                data-size={value.length>12?'small':value.length>7?'medium':'large'}
                aria-invalid={amount===null} aria-describedby={amount===null?'fund-denomination fund-bounds':'fund-denomination'}
                value={value} onChange={event=>setDraft(event.target.value)}
                onKeyDown={event=>{if(event.key==='Enter'&&amount!==null)setPurchase(amount)}}/>
              <span hidden id="fund-denomination">{denomination(currency)}</span>
            </label>
            <CurrencyPicker compact value={currency} language={locale}
              change={code=>{setSelectedDollars(amount);setCurrency(code);setDraft(null);return true}}/>
          </div>
          {amount===null?<small id="fund-bounds">{t('Enter an amount between','Saisis un montant entre')} {display(minimum)} {t('and','et')} {display(maximum)}.</small>:
            currency!=='USD'&&<small className="fund-rate">{display(amount,'USD')} · {t('Rate as of ','Taux du ')}
              {new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(quote.date+'T00:00:00Z'))}</small>}
          <input type="range" min="0" max="100" step="any" value={progress}
            style={{backgroundSize:progress+'% 4px,100% 4px'}}
            aria-label={t('Top-up amount','Montant de la recharge')} aria-valuetext={display(amount??minimum)}
            onKeyDown={event=>{
              const delta=event.key==='ArrowRight'||event.key==='ArrowUp'?1:event.key==='ArrowLeft'||event.key==='ArrowDown'?-1:0
              if(!delta)return
              event.preventDefault()
              selectAmount(Math.max(minimum,Math.min(maximum,(Math.round((amount??minimum)*100)+delta)/100)))
            }}
            onChange={event=>selectAmount(trackAmount(Number(event.target.value)))}/>
          <div className="fund-limits"><span>{presetLabel(minimum)}</span><span>{presetLabel(maximum)}</span></div>
        </div>
        <div className="fund-presets" data-converted={currency!=='USD'} role="group" aria-label={t('Quick amounts','Montants rapides')}>
          {quickAmounts.map(dollars=><button type="button" key={dollars} aria-pressed={amount===dollars}
            title={usd.format(dollars)} onClick={()=>selectAmount(dollars)}>
            {presetLabel(dollars).replace(' '+currency,'')}
            {currency!=='USD'&&<small>{shortUSD.format(dollars)}</small>}
          </button>)}
        </div>
        <GenerationEstimates dollars={amount} fr={fr}/>
      </div>
      <button className="fund-primary" disabled={amount===null} onClick={()=>setPurchase(amount)}>
        {t('Continue','Continuer')} <svg width="19" height="16" viewBox="0 0 19 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M1 8h16m-6-6 6 6-6 6"/></svg>
      </button>
      <p className="fund-note">{t('Test checkout · No charge','Paiement simulé · Aucun débit')}</p>
    </div>
    {purchase!==null && <PurchaseDialog dollars={purchase} display={display} currency={currency} signedIn={signedIn} fr={fr} close={()=>setPurchase(null)}/>}
  </dialog>
}
