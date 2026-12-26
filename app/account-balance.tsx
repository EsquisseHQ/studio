import { useCopy } from './i18n'
import { useEffect, useId, useState } from 'react'
import { AccountIcon } from './account-icon'
import { useDisplay } from './display-currency'
import type { Code } from './currency-picker'
import type { Language } from './language'

type Wallet = { balance:number; reference:number; studio?:'local'|'test'|'live';hasStudio?:boolean }
const empty:Wallet={balance:0,reference:0}

export function useWallet(owner:string|undefined,open:boolean,menu=false) {
  const [snapshot,setSnapshot]=useState<{owner:string;wallet:Wallet|null}>()
  const [demo,setDemo]=useState(false)
  useEffect(()=>{
    if(process.env.NODE_ENV==='development' && ['localhost','127.0.0.1'].includes(location.hostname)
      && new URLSearchParams(location.search).get('balanceDemo')==='70')setDemo(true)
  },[])
  useEffect(()=>{
    if(!owner||demo)return
    const controller=new AbortController()
    let pending=false
    async function refresh(){
      if(document.hidden||pending||!owner)return
      pending=true
      try{
        const res=await fetch('/api/account/billing?part='+(menu?'menu':'balance'),{cache:'no-store',signal:controller.signal})
        if(!res.ok)throw Error()
        const wallet:Wallet=await res.json()
        if(!Number.isFinite(wallet.balance)||!Number.isFinite(wallet.reference))throw Error()
        if(!controller.signal.aborted)setSnapshot({owner,wallet})
      }catch{
        if(!controller.signal.aborted)setSnapshot({owner,wallet:null})
      }finally{pending=false}
    }
    void refresh()
    const timer=setInterval(refresh,60000)
    document.addEventListener('visibilitychange',refresh)
    window.addEventListener('focus',refresh)
    window.addEventListener('studio-funds',refresh)
    return ()=>{
      controller.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange',refresh)
      window.removeEventListener('focus',refresh)
      window.removeEventListener('studio-funds',refresh)
    }
  },[owner,open,demo,menu])
  const wallet=demo?{balance:7000,reference:10000}:!owner?empty:snapshot?.owner===owner?snapshot.wallet:undefined
  const ratio=wallet&&wallet.reference>0?Math.max(0,Math.min(1,wallet.balance/wallet.reference)):0
  return {wallet,ratio,demo}
}

export function BalanceRing({ratio}:{ratio:number}){
  return <svg className="balance-ring" viewBox="0 0 42 42" aria-hidden="true">
    <circle cx="21" cy="21" r="19.5"/>
    <circle cx="21" cy="21" r="19.5" pathLength="100" strokeDasharray="100"
      strokeDashoffset={100*(1-ratio)} strokeLinecap={ratio===0?'butt':'round'} transform="rotate(-90 21 21)"/>
  </svg>
}

export function BalanceReference({wallet,currency,language}:{wallet:Wallet;currency:Code;language:Language}){
  const [visible,setVisible]=useState(false)
  const id=useId()
  const ui=useCopy()
  const usd=new Intl.NumberFormat(language,{style:'currency',currency:'USD'})
  useEffect(()=>{
    if(!visible)return
    function dismiss(event:KeyboardEvent){
      if(event.key!=='Escape')return
      event.stopPropagation()
      setVisible(false)
    }
    document.addEventListener('keydown',dismiss,true)
    return ()=>document.removeEventListener('keydown',dismiss,true)
  },[visible])
  return <span className="balance-info" onPointerEnter={e=>{if(e.pointerType==='mouse')setVisible(true)}}
    onPointerLeave={e=>{if(e.pointerType==='mouse')setVisible(false)}}>
    <button type="button" aria-label={ui('Balance details','Détail du solde')} aria-describedby={visible?id:undefined}
      onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))setVisible(true)}}
      onBlur={()=>setVisible(false)} onClick={e=>setVisible(current=>e.detail===0||!current)}>
      <AccountIcon name="info"/>
    </button>
    {visible&&<span className="account-reference" role="tooltip" id={id}>
      {currency!=='USD'&&<span>{ui('Balance','Solde')} <strong>{usd.format(wallet.balance/100)}</strong></span>}
      <span>{wallet.studio?ui('Total added','Total rechargé'):ui('After top-up','Après recharge')} <strong>{usd.format(wallet.reference/100)}</strong></span>
    </span>}
  </span>
}

export function BalanceAmount({wallet}:{wallet:Wallet|null|undefined}){
  const fx=useDisplay()
  if(!wallet)return wallet===undefined?'…':'—'
  return fx.cents(wallet.balance)
}
