'use client'

import { useEffect, useState } from 'react'
import { authClient } from '../../../lib/auth-client'
import { money } from '../../../lib/types'

type Key = {id:string; label:string; prefix:string}
type Account = {keys:Key[]; available_usd_cents:number}
export function ApiKeys() {
  const {data} = authClient.useSession()
  return data?.user ? <KeyList key={data.user.id}/> : <p>Sign in to create your Esquisse API key.</p>
}
function KeyList() {
  const [account,setAccount] = useState<Account>()
  const [label,setLabel] = useState('')
  const [secret,setSecret] = useState('')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const [revoking,setRevoking] = useState('')
  async function load() {
    const response = await fetch('/api/account/keys',{cache:'no-store'})
    if (!response.ok) throw Error('Could not load API keys.')
    setAccount(await response.json())
  }
  useEffect(() => { void load().catch(e => setError(e.message)) },[])
  async function update(method: 'POST'|'DELETE', body: {name:string}|{id:string}) {
    setBusy(true); setError('')
    try {
      const response = await fetch('/api/account/keys',{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
      const result = await response.json()
      if (!response.ok) throw Error(result.error)
      setSecret(result.key ?? ''); setLabel(''); setRevoking('')
      await load()
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not update keys.') }
    finally { setBusy(false) }
  }
  return <section className="developer-keys">
    <h2>API keys</h2>
    {account && <p>Available API credit <strong>{money(account.available_usd_cents,'USD')}</strong></p>}
    <form onSubmit={event => {event.preventDefault(); void update('POST',{name:label.trim()})}}>
      <label>Key name <input required maxLength={64} value={label} onChange={event => setLabel(event.target.value)} placeholder="My application"/></label>
      <button className="primary-light" disabled={busy || !account || !label.trim() || Boolean(secret)}>Create key</button>
    </form>
    {secret && <div role="status"><label>Copy this key now. It is shown once.
      <input aria-label="New API key" readOnly value={secret} onFocus={e => e.target.select()}/></label>
      <button type="button" onClick={() => setSecret('')}>Done</button></div>}
    {account?.keys.map(k => <div key={k.id}><strong>{k.label}</strong> <code>{k.prefix}…</code>
      {revoking === k.id ? <><button disabled={busy} onClick={() => void update('DELETE',{id:k.id})}>Confirm revocation</button>
        <button onClick={() => setRevoking('')}>Cancel</button></> :
        <button onClick={() => setRevoking(k.id)}>Revoke</button>}</div>)}
    {error && <p role="alert">{error}</p>}
  </section>
}
