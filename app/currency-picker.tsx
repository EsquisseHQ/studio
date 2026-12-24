import { useEffect, useId, useRef, useState } from 'react'
import { translator, type Language } from './language'
import { AccountIcon } from './account-icon'

export const currencies = {
  EUR: {name:'Euro', symbol:'€'},
  USD: {name:'US dollar', symbol:'$'},
  BTC: {name:'Bitcoin', symbol:'₿'},
  ETH: {name:'Ether', symbol:<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1 5 12l7 4 7-4zM5 14l7 9 7-9-7 4z"/></svg>},
  SOL: {name:'Solana', symbol:<svg viewBox="0 0 24 24" fill="currentColor"><path d="m6 4-4 4h16l4-4zM2 10l4 4h16l-4-4zm4 6-4 4h16l4-4z"/></svg>},
  KAS: {name:'Kaspa', symbol:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5"><path d="M17 3v18M6 4l10 8L6 20"/></svg>},
  XMR: {name:'Monero', symbol:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8"><path d="M1 17h5V7l6 6 6-6v10h5"/></svg>},
  USDT: {name:'Tether', symbol:'₮'}
}
export type Code = keyof typeof currencies
const codes = Object.keys(currencies) as Code[]

export function Coin({code}:{code:Code}) {
  return <span aria-hidden="true" className="currency-coin" data-code={code}>{currencies[code].symbol}</span>
}

export function CurrencyPicker({value,language,change,displayDate,compact}:{compact?:boolean;displayDate?:string;value:string;language:Language;change:(code:Code)=>boolean}) {
  const [open,setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const group = useId()
  const selected = codes.find(code=>code===value) ?? 'EUR'
  const t = translator(language)
  const label = t(displayDate?'Display currency':'Currency')
  useEffect(()=>{
    if (!open) return
    function dismiss(event:PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown',dismiss)
    return ()=>document.removeEventListener('pointerdown',dismiss)
  },[open])
  function close() { trigger.current?.focus();setOpen(false) }
  return <div ref={root} className="currency-picker" onBlur={e=>{
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
  }} onKeyDownCapture={e=>{
    if (open && e.key==='Escape') { e.preventDefault();e.stopPropagation();close() }
  }}>
    <div className="currency-heading">
    <button className="currency-trigger" ref={trigger} type="button" aria-controls={group} aria-expanded={open}
      aria-label={compact?label+" "+selected:undefined} onClick={()=>setOpen(!open)}>{!compact&&<><AccountIcon name="currency"/>{label}</>}
      <span className="currency-current"><Coin code={selected}/>{selected}<AccountIcon name="chevron"/></span>
    </button>
    {displayDate&&<details className="currency-info">
      <summary aria-label={language==='fr'?'À propos des devises':'About display currency'}><AccountIcon name="info"/></summary>
      <p>{language==='fr'?'Ton solde reste en USD. Les autres devises sont des estimations.':'Your balance is held in USD. Other currencies are estimates.'}
      <small>{language==='fr'?'Taux du ':'Rate as of '}{displayDate}</small></p>
    </details>}
    </div>
    {open && <div className="currency-choices" id={group} role="group" aria-label={label}>
      {codes.map(code=><button type="button" key={code} aria-pressed={selected===code}
        onClick={()=>{if(change(code)) close()}}>
        <Coin code={code}/><span className="currency-title"><strong>{code}</strong>
          <small>{code==='USD'?t('US dollar'):currencies[code].name}</small></span>
        {selected===code && <AccountIcon name="check"/>}
      </button>)}
    </div>}
  </div>
}
