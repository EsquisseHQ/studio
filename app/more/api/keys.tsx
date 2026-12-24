'use client'
import { useCopy } from '../../i18n'

import { Money } from '../../display-currency'
import { useEffect, useRef, useState } from 'react'
import { authClient } from '../../../lib/auth-client'
import { AuthDialog } from '../../auth-dialog'
import { Icon } from './api-icon'

type Key = {id:string; label:string; prefix:string; expires_on:string|null; expires_at:string|null}
type Account = {keys:Key[]; available_usd_cents:number}
const draftKey = 'esquisse-key-form'
const todayUTC = () => new Date().toISOString().slice(0,10)
const durationDays = ['7','30','90']
const expiryFormat = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'shortOffset'})

export function ApiKeys({initiallyOpen=false}:{initiallyOpen?:boolean}) {
  const ui=useCopy()
  const {data,isPending} = authClient.useSession()
  const [creating,setCreating] = useState(initiallyOpen)
  const [revision,setRevision] = useState(0)
  useEffect(()=>{
    if(data?.user && sessionStorage.getItem(draftKey)) setCreating(true)
  },[data?.user])
  return <>
    <header className="api-keys-intro">
      <span className="api-key-mark" aria-hidden="true"><Icon name="keys"/></span>
      <h1>API keys</h1>
      <p>{ui("Connect your app to the Esquisse API.")}</p>
      <div className="api-key-actions">
        <button type="button" className="api-create" aria-haspopup="dialog" onClick={()=>setCreating(true)}><Icon name="keys"/>{ui("Create API key")}</button>
        <a className="api-create api-see-pricing" href="/more/api?view=pricing"><Icon name="pricing"/>{ui("See pricing")}</a>
      </div>
    </header>
    {creating && <CreateKeyDialog signedIn={!!data?.user} pending={isPending} onCreated={()=>setRevision(n=>n+1)} close={()=>{
      sessionStorage.removeItem(draftKey)
      setCreating(false)
    }}/>}
    {data?.user && <KeyList key={data.user.id} revision={revision}/>}
  </>
}

function CreateKeyDialog({signedIn,pending,onCreated,close}:{signedIn:boolean;pending:boolean;onCreated:()=>void;close:()=>void}) {
  const ui=useCopy()
  const dialog=useRef<HTMLDialogElement>(null)
  const nameInput=useRef<HTMLInputElement>(null)
  const [name,setName]=useState('')
  const [expiration,setExpiration]=useState(false)
  const [duration,setDuration]=useState('30')
  const [startTime,setStartTime]=useState(0)
  const [date,setDate]=useState('')
  const expiryTime = duration==='custom' ? (date ? Date.parse(date+'T00:00:00Z')+86400000 : null) :
    startTime + Number(duration)*86400000
  const [busy,setBusy]=useState(false)
  const [signIn,setSignIn]=useState(false)
  const [error,setError]=useState('')
  const [secret,setSecret]=useState('')
  useEffect(()=>{
    const el=dialog.current!
    const saved=sessionStorage.getItem(draftKey)
    if(saved) {
      sessionStorage.removeItem(draftKey)
      try {
        const draft=JSON.parse(saved)
        const period=durationDays.includes(draft.duration) ? draft.duration : draft.date ? 'custom' : '30'
        setName(draft.name); setExpiration(draft.expiration ?? !!draft.date); setDate(draft.date || '')
        setDuration(period); setStartTime(Date.now())
      } catch { /* Start with an empty form for an unreadable draft. */ }
    }
    el.showModal()
    nameInput.current?.focus()
    return ()=>el.close()
  },[])
  async function submit() {
    if (busy || pending || !name.trim()) return
    if (!signedIn) {
      sessionStorage.setItem(draftKey,JSON.stringify({name,expiration,duration,date}))
      setSignIn(true)
      return
    }
    setBusy(true); setError('')
    try {
      const response=await fetch('/api/account/keys',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({name:name.trim(),expires_at:expiration && expiryTime!==null ? new Date(expiryTime).toISOString() : undefined})})
      const result=await response.json()
      if(!response.ok) throw Error(result.error)
      setSecret(result.key); onCreated()
    } catch(e) { setError(e instanceof Error?e.message:'Could not create key.') }
    finally { setBusy(false) }
  }
  return <><dialog className="api-key-dialog" ref={dialog} aria-labelledby="create-key-title"
    onCancel={event=>{event.preventDefault(); if(!busy) close()}}
    onClick={event=>{if(event.target===dialog.current && !busy) close()}}>
    <div className="api-key-sheet">
      <header><h2 id="create-key-title">{secret?'API key created':ui("Create API key")}</h2>
        <button type="button" aria-label={ui("Close")} disabled={busy} onClick={close}>×</button></header>
      {secret ? <div className="api-key-result">
        <label>{ui("Copy this key now. It is shown once.")}<input autoFocus aria-label={ui("New API key")} readOnly value={secret} onFocus={e=>e.target.select()}/></label>
        <footer><button type="button" className="api-create" onClick={close}>{ui("Done")}</button></footer>
      </div> : <form onSubmit={event=>{event.preventDefault(); void submit()}}>
        <label className="api-key-name">API key name<input ref={nameInput} required maxLength={64} autoComplete="off" placeholder={ui("Enter name")} value={name} onChange={e=>setName(e.target.value)}/></label>
        <div className="api-key-expiry-block">
          <label className="api-key-expiry">{ui("Set expiration date")}<input type="checkbox" role="switch" checked={expiration}
            onChange={e=>{setExpiration(e.target.checked); setStartTime(Date.now())}}/></label>
          {expiration && <div className="api-key-expiry-options">
            <select aria-label={ui("Expiration period")} value={duration} onChange={e=>{setDuration(e.target.value); setStartTime(Date.now())}}>
              {durationDays.map(days=><option key={days} value={days}>{days} {ui("days")}</option>)}
              <option value="custom">{ui("Custom date")}</option>
            </select>
            {duration==='custom' && <label className="api-key-date">{ui("Valid through (UTC)")}<input type="date" required min={todayUTC()} value={date} onChange={e=>setDate(e.target.value)}/></label>}
            {expiryTime!==null && <p aria-live="polite">{ui("This key will expire on")} <time dateTime={new Date(expiryTime).toISOString()}>{expiryFormat.format(expiryTime)}</time>.</p>}
          </div>}
        </div>
        <div className="api-key-note"><strong>{ui("Keep your API key safe")}</strong><p>{ui("Copy it after creation and store it securely. You’ll only see it once.")}</p></div>
        {error && <p role="alert">{error}</p>}
        <footer><button type="button" className="api-create api-see-pricing" disabled={busy} onClick={close}>{ui("Cancel")}</button>
          <button type="submit" className="api-create" disabled={pending || busy || !name.trim() || (expiration && expiryTime===null)}>{busy?ui("Creating…"):ui("Create key")}</button></footer>
      </form>}
    </div>
  </dialog>{signIn && <AuthDialog close={()=>setSignIn(false)}/>}</>
}

function KeyList({revision}:{revision:number}) {
  const ui=useCopy()
  const [account,setAccount] = useState<Account>()
  const [error,setError] = useState('')
  const [revoking,setRevoking] = useState('')
  const [busy,setBusy] = useState(false)
  useEffect(() => {
    let current=true
    async function load() {
      const response=await fetch('/api/account/keys',{cache:'no-store'})
      if(!response.ok) throw Error('Could not load API keys.')
      const result=await response.json()
      if(current) setAccount(result)
    }
    void load().catch(e=>{if(current) setError(e.message)})
    return ()=>{current=false}
  },[revision])
  async function revoke(id:string) {
    setBusy(true); setError('')
    try {
      const response=await fetch('/api/account/keys',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})})
      if(!response.ok) throw Error((await response.json()).error)
      setAccount(previous=>previous && {...previous,keys:previous.keys.filter(k=>k.id!==id)})
      setRevoking('')
    } catch(e) { setError(e instanceof Error?e.message:'Could not revoke key.') }
    finally { setBusy(false) }
  }
  return <section className="developer-keys">
    <h2>{ui("Your keys")}</h2>
    {account && <p>{ui("Available API credit")} <strong><Money cents={account.available_usd_cents}/></strong></p>}
    {account?.keys.map(k=><div key={k.id}><strong>{k.label}</strong> <code>{k.prefix}…</code>
      {k.expires_on && <small>{k.expires_on<todayUTC()?ui("Expired"):ui("Valid through")} {k.expires_on} UTC</small>}
      {k.expires_at && <small>{Date.parse(k.expires_at)<=Date.now()?ui("Expired"):ui("Expires")} {expiryFormat.format(new Date(k.expires_at))}</small>}
      {revoking===k.id ? <><button disabled={busy} onClick={()=>void revoke(k.id)}>{ui("Confirm revocation")}</button>
        <button disabled={busy} onClick={()=>setRevoking('')}>{ui("Cancel")}</button></> :
        <button onClick={()=>setRevoking(k.id)}>{ui("Revoke")}</button>}</div>)}
    {error && <p role="alert">{error}</p>}
  </section>
}
