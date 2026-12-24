'use client'

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import { currencies, type Code } from './currency-picker'
import { useLanguage, type Language } from './language'

const key='esquisse.profile.currency'
const change='esquisse-display-currency'
function preference():Code {
  try {
    const code=localStorage.getItem(key)
    if(code&&Object.hasOwn(currencies,code))return code as Code
  }catch{ /* Storage can be disabled. */ }
  return 'USD'
}
function subscribe(sync:()=>void){
  window.addEventListener(change,sync)
  window.addEventListener('storage',sync)
  return ()=>{window.removeEventListener(change,sync);window.removeEventListener('storage',sync)}
}
export function saveDisplayCurrency(code:Code){
  try{
    localStorage.setItem(key,code)
    window.dispatchEvent(new Event(change))
    return true
  }catch{return false}
}

const rateUrl='https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json'
// Units per USD. Keep the existing dated quote for offline previews.
const offline={
  date:'2026-12-08',
  rates:{USD:1,EUR:0.92113579,BTC:0.000021023366,ETH:0.00069156464,SOL:0.016688649,
    KAS:34.83682257,XMR:0.0028838218,USDT:0.99968816}
}
let current=offline
let lastAttempt=0
const listeners=new Set<()=>void>()
function watchRates(fn:()=>void){
  listeners.add(fn)
  return ()=>{listeners.delete(fn)}
}
async function refresh(){
  if(document.hidden||Date.now()-lastAttempt<15*60*1000)return
  lastAttempt=Date.now()
  try{
    const response=await fetch(rateUrl,{signal:AbortSignal.timeout(8000),referrerPolicy:'no-referrer'})
    if(!response.ok)return
    const data=await response.json()
    const date=data.date
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<current.date||new Date(date).toISOString().slice(0,10)!==date)return
    const rates={...offline.rates}
    for(const code of Object.keys(rates) as Code[]){
      const value=data.usd?.[code.toLowerCase()]
      if(!Number.isFinite(value)||value<=0||(code==='USD'&&value!==1))return
      rates[code]=value
    }
    current={date,rates}
    listeners.forEach(fn=>fn())
  }catch{ /* Keep the last complete quote, including its date. */ }
}
export function useRates(enabled:boolean){
  const quote=useSyncExternalStore(watchRates,()=>current,()=>offline)
  useEffect(()=>{
    if(!enabled)return
    void refresh()
    const timer=setInterval(refresh,60*60*1000)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}
  },[enabled])
  return quote
}

function display(code:Code,language:Language,quote:typeof offline){
  const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:8})
  const normal=new Intl.NumberFormat(language,{style:'currency',currency:code==='EUR'?'EUR':'USD'})
  const precise=new Intl.NumberFormat(language,{style:'currency',currency:code==='EUR'?'EUR':'USD',maximumFractionDigits:8})
  const crypto=new Intl.NumberFormat(language,{maximumSignificantDigits:5})
  const converted=code!=='USD'
  function text(dollars:number,original?:string){
    if(!converted)return original??usd.format(dollars)
    const value=dollars*quote.rates[code]
    const formatted=code==='EUR'?(Math.abs(value)<0.1?precise:normal).format(value):crypto.format(value)+' '+code
    return (dollars?'≈ ':'')+formatted
  }
  function title(dollars:number){
    return usd.format(dollars)+' USD · '+(language==='fr'?'Taux du ':'Rate as of ')+quote.date
  }
  function amount(dollars:number,original?:string){
    const value=text(dollars,original)
    return converted?<data className="fx-value" value={dollars} title={title(dollars)}>{value}</data>:value
  }
  function cents(value:number){return amount(value/100,normal.format(value/100))}
  function centsText(value:number){return text(value/100,normal.format(value/100))}
  function price(value:number,source:'USD'|'EUR'='USD'){
    return value/100/quote.rates[source]
  }
  return {code,converted,quote,text,title,amount,cents,centsText,price}
}
const DisplayContext=createContext(display('USD','en',offline))
export function DisplayCurrencyProvider({children}:{children:ReactNode}){
  const code=useSyncExternalStore(subscribe,preference,():Code=>'USD')
  const language=useLanguage()
  const quote=useRates(code!=='USD')
  const value=useMemo(()=>display(code,language,quote),[code,language,quote])
  return <DisplayContext.Provider value={value}>{children}</DisplayContext.Provider>
}
export const useDisplay=()=>useContext(DisplayContext)
export function Money({cents,original,source='USD'}:{cents:number;original?:string;source?:'USD'|'EUR'}){
  const fx=useDisplay()
  const dollars=fx.price(cents,source)
  return fx.amount(dollars,source==='USD'?original:undefined)
}
export function DisplayUnit(){return useDisplay().code}
