'use client'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {AuthDialog} from '../auth-dialog'
import {useCopy} from '../i18n'
import {money} from '../../lib/types'

type State={mode:'local'|'test'|'live'|null;provider:'stripe'|'stancer'|'local';pending:string[];pilot?:boolean;available:number;held:number;prices:number[];
  history:{kind:'deposit'|'hold'|'image'|'released';created:number;amount:number}[]}
const usd=(n:number)=>money(n/10000,'USD')
async function wallet(body?:object){
  const res=await fetch('/api/account/wallet',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
  if(!res.ok)throw Error('Wallet unavailable')
  return res.json()
}

export function StudioFunds({signedIn,children}:{signedIn:boolean;children:ReactNode}){
  const t=useCopy()
  const [login,setLogin]=useState(false)
  const [data,setData]=useState<State>()
  const [draft,setDraft]=useState('5')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const [processing,setProcessing]=useState(false)
  const [preview,setPreview]=useState(false)
  const order=useRef('')
  useEffect(()=>{
    if(!signedIn)return
    let active=true
    const load=async()=>{
      const id=new URLSearchParams(location.search).get('order')
      if(id){
        const result=await wallet({action:'confirm',id}).catch(()=>null)
        if(active && result?.paid){
          history.replaceState(null,'','/top-up')
          window.dispatchEvent(new Event('studio-funds'))
        }
        else if(active&&result?.pending)setProcessing(true)
        else if(active)setError(true)
      }
      const result=await wallet()
      if(active)setData(result)
    }
    void load().catch(()=>{if(active)setError(true)})
    return ()=>{active=false}
  },[signedIn])
  if(!signedIn)return <>
    <div className="funds-login"><button onClick={()=>setLogin(true)}>{t('Sign in to view your Studio balance','Connecte-toi pour voir ton solde Studio')} →</button></div>
    {login&&<AuthDialog close={()=>setLogin(false)}/>}{children}
  </>
  if(!data)return <main className="tu-page" aria-busy={!error}>{error&&<button onClick={()=>location.reload()}>{t('Retry','Réessayer')}</button>}</main>
  if(data.pilot)return <><div className="funds-login">{t('Pilot account · Muse uses real ToAPIs credits. Use a separate Studio account to try the free test wallet.','Compte pilote · Muse consomme de vrais crédits ToAPIs. Utilise un autre compte Studio pour essayer le portefeuille de test gratuit.')}</div>{children}</>
  if(!data.mode)return children
  if(preview)return <><div className="funds-login"><button onClick={()=>setPreview(false)}>← {t('Studio balance','Solde Studio')}</button></div>{children}</>
  const mode=data.mode
  const cents=Math.round(Number(draft.replace(',','.'))*100)
  const valid=/^\d{1,3}([.,]\d{1,2})?$/.test(draft)&&cents>=500&&cents<=10000
  async function checkPayments(){
    if(busy||!data)return
    setBusy(true);setError(false)
    try{
      let pending=false
      for(const id of data.pending){
        const result=await wallet({action:'confirm',id})
        if(result.pending)pending=true
        if(result.paid&&new URLSearchParams(location.search).get('order')===id)
          history.replaceState(null,'','/top-up')
      }
      setProcessing(pending)
      setData(await wallet())
      window.dispatchEvent(new Event('studio-funds'))
    }catch{setError(true)}
    finally{setBusy(false)}
  }
  async function pay(){
    if(!valid||busy)return
    setBusy(true);setError(false)
    order.current||=crypto.randomUUID()
    try{
      const result=await wallet({action:'checkout',mode,cents,id:order.current})
      if(result.url){location.assign(result.url);return}
      if(!result.paid)throw Error()
      setData(await wallet())
      window.dispatchEvent(new Event('studio-funds'))
      order.current=''
    }catch{setError(true)}
    finally{setBusy(false)}
  }
  const labels={deposit:t('Top up','Recharge'),hold:t('Reserved','Réservé'),image:'Muse Image 2.0',released:t('Released','Réservation annulée')}
  return <main className="tu-page upgrade-page">
    <header className="tu-hero">
      <small>{mode==='live'?t('Studio balance','Solde Studio'):t('Test balance','Solde de test')} · USD</small>
      <h1>{usd(data.available)}</h1>
      <p>{mode==='live'?t('Prepaid balance for Muse Image 2.0.','Solde prépayé pour Muse Image 2.0.'):
        t('Test only. No real payment or request to Muse.','Mode test. Aucun paiement réel et aucun envoi à Muse.')}</p>
      {data.held>0&&<p>{labels.hold} · {usd(data.held)}</p>}
    </header>
    <div className="tu-heading"><h2>{t('Top up','Recharger')}</h2><a href="/image?model=muse-image-2.0">{t('Create an image','Créer une image')} →</a></div>
    <p className="tu-note">Muse Image 2.0 · 1K {usd(data.prices[0])} · 2K {usd(data.prices[1])} · {t('Service fee included','Frais de service inclus')}</p>
    <form className="tu-custom" onSubmit={e=>{e.preventDefault();void pay()}}>
      <label>{t('Amount in USD','Montant en USD')}<span><b>$</b><input inputMode="decimal" value={draft} aria-invalid={!valid} disabled={busy}
       onChange={e=>{setDraft(e.target.value);order.current=''}}/></span></label>
      <p>{valid?'≈ '+Math.floor(cents*10000/data.prices[0])+' images 1K':'5 – 100 USD'}</p>
      <button className="tu-buy" disabled={busy||!valid}>{busy?'…':mode==='local'?t('Add test credits','Ajouter des crédits de test'):mode==='test'?(data.provider==='stancer'?'Stancer · Test':'Stripe · Test'):t('Continue to Stripe','Continuer vers Stripe')}</button>
    </form>
    {error&&<p role="alert">{t('Payment not confirmed. Check your balance before retrying.','Paiement non confirmé. Vérifie ton solde avant de réessayer.')}</p>}
    {processing&&<p role="status">{t('Payment processing. Check again before paying twice.','Paiement en cours. Vérifie son état avant de payer à nouveau.')}</p>}
    {data.pending?.length>0&&<button className="tu-note" disabled={busy} onClick={checkPayments}>{t('Check pending Stancer payments','Vérifier les paiements Stancer en attente')}</button>}
    <div className="tu-heading"><h2>{t('Recent activity','Activité récente')}</h2></div>
    {data.history.length===0&&<p className="tu-note">{t('No transactions yet.','Aucune transaction pour le moment.')}</p>}
    {data.history.map((item,i)=><div className="funds-entry" key={i}><span>{labels[item.kind]} · {new Date(item.created).toLocaleDateString()}</span><strong>{usd(item.amount)}</strong></div>)}
    <button className="tu-note" onClick={()=>setPreview(true)}>{t('Explore the checkout demo','Voir la démo des moyens de paiement')} →</button>
  </main>
}
