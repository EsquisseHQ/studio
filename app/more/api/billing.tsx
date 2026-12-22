'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { authClient } from '../../../lib/auth-client'
import { money } from '../../../lib/types'
import { AuthDialog } from '../../auth-dialog'
import { CreditPreview } from './credit-preview'
import { DatePicker, dateLabel, type Period } from './analytics-dates'
import { Icon } from './api-icon'
import './analytics.css'
import './billing.css'

const fields = {name:'Customer name',email:'Billing email',contact:'Billing contact',line1:'Address line 1',
  line2:'Address line 2',city:'City',state:'State',postal:'Postal code',country:'Country',taxType:'Tax type',taxId:'Tax ID number'} as const
type Address = Partial<Record<keyof typeof fields,string>>
export type BillingSummary = {balance:number; monthlySpend:number; address:Address; demoCard:boolean}
type Entry = {type:'credit'|'usage'; date:number|null; amount:number; status:string}
const endpoint='/api/account/billing'
const usd=(cents:number)=>money(cents,'USD')

function Amount({cents}:{cents?:number}) {
  if (cents===undefined) return <strong className="bill-amount">—</strong>
  const [whole,fraction]=usd(cents).split('.')
  return <strong className="bill-amount">{whole}<span>.{fraction}</span></strong>
}

async function save(change:{address:Address}|{demoCard:boolean}) {
  const response=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(change)})
  if (!response.ok) throw new Error('Could not save your changes. Try again.')
}

const frenchFields:Record<keyof Address,string> = {
  name:'Nom du client',email:'E-mail de facturation',contact:'Contact de facturation',line1:'Adresse',
  line2:'Complément d’adresse',city:'Ville',state:'Région',postal:'Code postal',country:'Pays',
  taxType:'Type de taxe',taxId:'Numéro fiscal'
}
export function BillingAddress({address,name,email,enabled,fr=false,onSaved}:{
  address:Address;name:string;email:string;enabled:boolean;fr?:boolean;onSaved?:(value:Address)=>void
}) {
  const [notice,setNotice]=useState('')
  const [busy,setBusy]=useState(false)
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    setBusy(true);setNotice('')
    try {
      const value=Object.fromEntries(form.entries()) as Address
      await save({address:value});onSaved?.(value);setNotice(fr?'Adresse enregistrée.':'Billing address saved.')
    }
    catch {setNotice(fr?'Enregistrement impossible. Réessaie.':'Could not save this address. Try again.')}
    finally {setBusy(false)}
  }
  return <section><h2>{fr?'Adresse de facturation':'Billing address'}</h2><form className="bill-address" onSubmit={submit} onChange={()=>setNotice('')}>
    <fieldset disabled={!enabled || busy}>
      {(Object.keys(fields) as (keyof typeof fields)[]).map(key=><label key={key}>{fr?frenchFields[key]:fields[key]}
        <input name={key} type={key==='email'?'email':'text'} maxLength={key==='email'?254:200}
          defaultValue={address[key] ?? (key==='name'?name:key==='email'?email:'')}/></label>)}
    </fieldset>
    <footer><span role="status">{notice}</span><button className="ua-button" disabled={!enabled || busy}>{busy?(fr?'Enregistrement…':'Saving…'):(fr?'Enregistrer':'Save')}</button></footer>
  </form></section>
}

function Transactions({signedIn,today}:{signedIn:boolean;today:string}) {
  const [period,setPeriod]=useState<Period|null>(null)
  const [type,setType]=useState('')
  const [status,setStatus]=useState('')
  const [page,setPage]=useState(0)
  const [retry,setRetry]=useState(0)
  const [response,setResponse]=useState<{key:string;entries:Entry[];more:boolean;error?:boolean}>()
  const params=new URLSearchParams({part:'history',page:String(page)})
  if (period) {params.set('start',period.start);params.set('end',period.end)}
  if (type) params.set('type',type)
  if (status) params.set('status',status)
  const query=params.toString(), key=query+'/'+retry
  useEffect(()=>{
    if (!signedIn) return
    const controller=new AbortController()
    fetch(endpoint+'?'+query,{signal:controller.signal,cache:'no-store'}).then(async r=>{
      if (!r.ok) throw new Error()
      const data=await r.json()
      if (!controller.signal.aborted) setResponse({...data,key})
    }).catch(()=>{if (!controller.signal.aborted) setResponse({key,entries:[],more:false,error:true})})
    return ()=>controller.abort()
  },[signedIn,key,query])
  const data=response?.key===key?response:undefined
  const filtered=!!(period || type || status)
  return <section><div className="bill-toolbar"><h2>Transaction history</h2><div className="ua-actions">
    {period && <button className="ua-button" onClick={()=>{setPeriod(null);setPage(0)}}>All time</button>}
    <DatePicker today={today} period={period ?? {start:today.slice(0,8)+'01',end:today}}
      presetLabel={period?period.start+' – '+period.end:'All time'} apply={p=>{setPeriod(p);setPage(0)}}/>
    <details className="bill-filter"><summary className="ua-button"><Icon name="filter"/>Filter{(type || status)?' •':''}</summary>
      <div><label>Type<select value={type} onChange={e=>{setType(e.target.value);setPage(0)}}>
        <option value="">All types</option><option value="credit">Credit grant</option><option value="usage">Usage</option></select></label>
      <label>Status<select value={status} onChange={e=>{setStatus(e.target.value);setPage(0)}}>
        <option value="">All statuses</option>{['Completed','Reserved','Failed'].map(s=><option key={s}>{s}</option>)}</select></label></div>
    </details></div></div>
    {data?.entries.length ? <div className="bill-table"><table><thead><tr><th>Date (UTC)</th><th>Transaction</th><th>Status</th><th>Amount</th></tr></thead>
      <tbody>{data.entries.map((entry,i)=><tr key={i}><td>{entry.date===null?'Date unavailable':dateLabel(new Date(entry.date).toISOString())}</td>
        <td>{entry.type==='credit'?'Credit grant':'API usage'}</td><td>{entry.status}</td><td>{entry.amount>0?'+':''}{usd(entry.amount)}</td></tr>)}</tbody></table>
      {(page>0 || data.more) && <footer><button disabled={page===0} onClick={()=>setPage(page-1)}>Previous</button><span>Page {page+1}</span><button disabled={!data.more} onClick={()=>setPage(page+1)}>Next</button></footer>}</div> :
      <div className="bill-empty" role="status"><Icon name="docs"/>
        <strong>{data?.error?'Could not load transactions':signedIn && !data?'Loading transactions…':filtered?'No matching transactions':'No transaction history'}</strong>
        {!filtered && !data?.error && <p>Your API usage and credit grants appear here.</p>}
        {data?.error && <button className="ua-button" onClick={()=>setRetry(retry+1)}>Retry</button>}</div>}
  </section>
}

function BillingAccount({user,pending,today}:{user?:{id:string;name:string;email:string};pending:boolean;today:string}) {
  const [summary,setSummary]=useState<BillingSummary>()
  const [revision,setRevision]=useState(0)
  const [error,setError]=useState(false)
  const [modal,setModal]=useState<'funds'|'auto'|'card'|'auth'|null>(null)
  const owner=user?.id
  useEffect(()=>{
    if (!owner) return
    const controller=new AbortController()
    setError(false)
    fetch(endpoint,{signal:controller.signal,cache:'no-store'}).then(async r=>{
      if (!r.ok) throw new Error()
      const data=await r.json()
      if (!controller.signal.aborted) setSummary(data)
    }).catch(()=>{if (!controller.signal.aborted) setError(true)})
    return ()=>controller.abort()
  },[owner,revision])
  function showCard() {setModal(owner?'card':'auth')}
  return <section className="bill"><h1>Billing</h1>
    <header className="bill-balance"><h2>Balance</h2><Amount cents={summary?.balance}/>
      <div className="ua-actions ua-funding"><button className="ua-button" onClick={()=>setModal('funds')}><Icon name="wallet"/>Add funds</button>
      <button className="ua-button" onClick={()=>setModal('auto')}><Icon name="repeat"/>Auto top-up <span>Off</span></button></div>
      {!pending && !owner && <button className="bill-link" onClick={()=>setModal('auth')}>Sign in to see your balance</button>}
      {error && <button className="bill-link" onClick={()=>setRevision(revision+1)}>Could not load billing. Retry</button>}</header>
    <section><h2>Billing overview</h2><div className="bill-cards">
      <article><Amount cents={summary?0:undefined}/><h3>Current invoice due</h3><p>API usage is prepaid.</p></article>
      <article><Amount cents={summary?.monthlySpend}/><h3>Monthly spend</h3><p>{dateLabel(today,{month:'long',year:'numeric'})} · UTC</p></article>
      <article><Amount cents={summary?0:undefined}/><h3>Monthly commitment</h3><p>Pay as you go</p></article></div></section>
    <section><div className="bill-toolbar"><h2>Payment methods</h2>{!summary?.demoCard && <button className="ua-button" disabled={pending || (!!owner && !summary)} onClick={showCard}>+ Add card</button>}</div>
      <div className="bill-empty"><Icon name="card"/><strong>{summary?.demoCard?'Test card •••• 4242':owner && !summary?'Payment methods unavailable':'No payment methods'}</strong>
      <p>{summary?.demoCard?'Demo payment method':'Try adding a test card in the pilot.'}</p>
      <button className="ua-button" disabled={pending || (!!owner && !summary)} onClick={showCard}>{summary?.demoCard?'Remove test card':'+ Add card'}</button></div></section>
    <Transactions signedIn={!!owner} today={today}/>
    <BillingAddress key={summary?'loaded':'waiting'} enabled={!!summary} address={summary?.address ?? {}} name={user?.name ?? ''} email={user?.email ?? ''}/>
    {(modal==='auto' || modal==='funds') && <CreditPreview mode={modal} balance={summary?.balance ?? null} close={()=>setModal(null)}/>}
    {modal==='auth' && <AuthDialog close={()=>setModal(null)}/>}
    {modal==='card' && summary && <TestCardDialog active={summary.demoCard} close={()=>setModal(null)}
      saved={demoCard=>setSummary({...summary,demoCard})}/>}
  </section>
}

export function TestCardDialog({active,close,saved,fr=false}:{
  active:boolean;close:()=>void;saved:(active:boolean)=>void;fr?:boolean
}) {
  const t=(en:string,french:string)=>fr?french:en
  const dialog=useRef<HTMLDialogElement>(null)
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState(false)
  useEffect(()=>{dialog.current?.showModal()},[])
  async function toggle() {
    setSaving(true);setError(false)
    try {await save({demoCard:!active});saved(!active);close()}
    catch {setError(true);setSaving(false)}
  }
  return <dialog className="ua-credit bill-card-dialog" ref={dialog} aria-labelledby="bill-card-title" onClose={close}>
    <header><h2 id="bill-card-title">{active?t('Remove test card','Retirer la carte test'):t('Add card','Ajouter une carte')}</h2>
      <button aria-label={t('Close','Fermer')} onClick={close}>×</button></header>
    <div className="bill-test-card"><Icon name="card"/><strong>{t('Test card','Carte test')}</strong><span>••••　••••　••••　4242</span></div>
    <p>{t('This sample card previews the payment method on your account. Payments are disabled in the pilot.','Cette carte permet de simuler un moyen de paiement. Les paiements sont désactivés dans cette version.')}</p>
    {error && <p role="alert">{t('Could not save the test card. Try again.','Enregistrement impossible. Réessaie.')}</p>}
    <footer><button className="ua-button" onClick={close}>{t('Cancel','Annuler')}</button>
      <button className="ua-button" disabled={saving} onClick={toggle}>{active?t('Remove','Retirer'):t('Add test card','Ajouter la carte test')}</button></footer>
  </dialog>
}

export function Billing({today}:{today:string}) {
  const {data,isPending}=authClient.useSession()
  return <BillingAccount key={data?.user.id ?? 'guest'} user={data?.user} pending={isPending} today={today}/>
}
