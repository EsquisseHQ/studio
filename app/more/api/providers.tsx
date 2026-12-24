'use client'
import { Label, useCopy } from '../../i18n'

import { Money } from '../../display-currency'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { authClient } from '../../../lib/auth-client'
import { demoConnections, changeDemo } from '../../../lib/provider-demo'
import { AuthDialog } from '../../auth-dialog'
import { Icon } from './api-icon'
import './providers.css'

export const providers = [
  {id:'wavespeed',name:'WaveSpeed',domain:'wavespeed.ai',description:'Image & video',hint:'Use a WaveSpeed API key with access to your balance.'},
  {id:'fal',name:'fal',domain:'fal.ai',description:'Image, video & audio',hint:'Use a fal key with billing:usage:read permission. A read-only key is enough.'},
  {id:'openrouter',name:'OpenRouter',domain:'openrouter.ai',description:'Language models',hint:'If your key cannot read account credits, we’ll show its remaining allowance when available.'}
] as const
export type Provider = typeof providers[number]
export type Connection = {provider:string;balance:number|null;allowance:number;checked:string;stale:number}
type Account = {
  credit:number
  connections:Connection[]
  keys:{id:string;label:string;prefix:string}[]
  routes:{scope:string;provider:string}[]
}
const endpoint = '/api/account/providers'
const dollars = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:4})
const checked = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})

export function Providers() {
  return <PricingConnections/>
}

const ConnectionContext = createContext<{connections:Connection[];demo:boolean;disabled:boolean;open:(item:Provider)=>void}|null>(null)

export function ConnectProvider({name}:{name:string}) {
  const context = useContext(ConnectionContext)
  const item = providers.find(p=>p.name===name)
  if (!context || !item) return null
  const linked = context.connections.find(c=>c.provider===item.id)
  const label = !linked?'Connect':context.demo?'Demo':linked.stale?'Manage':'Connected'
  return <button type="button" className="pc-connect" data-connected={label==='Connected'} disabled={context.disabled}
    aria-label={label+' '+name} aria-haspopup="dialog" onClick={event=>{
      event.preventDefault()
      event.stopPropagation()
      context.open(item)
    }}>{label}</button>
}

export function PricingConnections({children}:{children?:ReactNode}) {
  const {data,isPending,error} = authClient.useSession()
  const demo=!data && error?.status===503
  return <ProviderPanel key={data?.user.id || String(demo)} demo={demo} signedIn={!!data?.user} pending={isPending}>{children}</ProviderPanel>
}

function ProviderPanel({signedIn,pending,demo,children}:{signedIn:boolean;pending:boolean;demo:boolean;children?:ReactNode}) {
  const ui=useCopy()
  const [account,setAccount] = useState<Account>()
  const [editing,setEditing] = useState<Provider>()
  const [signIn,setSignIn] = useState(false)
  const [busy,setBusy] = useState('')
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [retry,reload] = useState(0)
  useEffect(()=>{
    if(demo) {
      const refresh=()=>setAccount({credit:5000,connections:demoConnections(),routes:[],keys:[]})
      refresh()
      window.addEventListener('storage',refresh)
      return ()=>window.removeEventListener('storage',refresh)
    }
    if (!signedIn) return
    const controller = new AbortController()
    fetch(endpoint,{signal:controller.signal,cache:'no-store'}).then(async response=>{
      if (!response.ok) throw new Error()
      setAccount(await response.json())
    }).catch(()=>{if(!controller.signal.aborted) setError(ui("Could not load providers."))})
    return ()=>controller.abort()
  },[signedIn,retry,demo])

  async function save(change:Record<string,string>) {
    if (busy) return
    if(demo) {
      try {
        const connections=changeDemo(change.provider,change.action==='disconnect')
        setAccount({credit:5000,connections,routes:[],keys:[]})
        setEditing(undefined)
      } catch {setError('Allow local storage to try the demo.')}
      return
    }
    setBusy(change.action)
    setError('')
    setNotice('')
    try {
      const response = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(change)})
      const result = await response.json()
      if (!response.ok) {
        setError(result.error || 'Could not save your changes.')
        if (change.action==='refresh') reload(n=>n+1)
        return
      }
      setAccount(result)
      setEditing(undefined)
      if (change.action==='route') setNotice('Preference saved')
    } catch { setError('Connection interrupted. Reload to check your changes.') }
    finally { setBusy('') }
  }
  const disabled = pending || !!busy || (signedIn && !account)
  const dialogs = <>
    {editing && <ProviderDialog item={editing} demo={demo} connected={!!account?.connections.some(c=>c.provider===editing.id)}
      busy={busy} error={error} signedIn={signedIn} save={save} signIn={()=>{setEditing(undefined);setSignIn(true)}}
      close={()=>{setEditing(undefined);setError('')}}/>}
    {signIn && <AuthDialog close={()=>setSignIn(false)}/>}
  </>
  if (children) return <ConnectionContext.Provider value={{demo,connections:account?.connections ?? [],disabled:disabled && !error,open:item=>{
    setEditing(item)
    if (!account && signedIn) reload(n=>n+1)
    else setError('')
  }}}>
    {children}<div className="byok byok-pricing">{dialogs}</div>
  </ConnectionContext.Provider>
  function route(scope:string,label:string) {
    const current = account?.routes.find(item=>item.scope===scope)?.provider
    return <select value={current ?? (scope==='default'?'esquisse':'inherit')} disabled={disabled || !signedIn}
      aria-label={label} onChange={event=>save({action:'route',scope,provider:event.target.value})}>
      {scope!=='default' && <option value="inherit"><Label text="Use default"/></option>}
      <option value="esquisse">Esquisse</option>
      {providers.map(item=>{
        const linked = account?.connections.find(row=>row.provider===item.id)
        return <option key={item.id} value={item.id} disabled={!linked || !!linked.stale}>{item.name}{!linked?' · Connect first':linked.stale?' · Refresh first':''}</option>
      })}
    </select>
  }
  return <div className="byok">
    <header>
      <h1>{ui("Providers")}</h1>
      <p>{demo?ui("Public demo · Try sample connections and balances in this browser. No real API keys or charges."):ui("Bring your own API keys and track your credits across providers.")}</p>
    </header>
    <div className="byok-wallet">
      <svg viewBox="0 0 640 120" preserveAspectRatio="none" aria-hidden="true">
        {Array.from({length:21},(_,n)=><path key={n} d={`M0 ${100+n*3} C180 ${130-n*9} 235 ${-100+n*16} 390 ${60+n*3} S560 ${145-n*12} 655 ${50+n*5}`}/>)}
      </svg>
      <div><strong><Icon name="wallet"/>Esquisse API balance</strong>
        <b>{account?<Money cents={account.credit} original={dollars.format(account.credit/100)}/>:'—'}</b>
      </div>
      {demo ? <a href="/agent" className="byok-btn">{ui("Try Régie")}</a> : !signedIn && !pending ? <button className="byok-btn" onClick={()=>setSignIn(true)}>{ui("Sign in")}</button> :
        <a className="byok-btn" href="/more/api?view=billing"><Icon name="card"/>{ui("Billing")}</a>}
    </div>
    <h2><Icon name="providers"/>{ui("External providers")}</h2>
    <p>{ui("Credits stay with each provider. Esquisse’s 12.5% fee applies only to live BYOK usage.")}</p>
    {error && !editing && <p role="alert">{error} {!account && <button onClick={()=>{setError('');reload(n=>n+1)}}>{ui("Retry")}</button>}</p>}
    <div className="byok-list">
      {providers.map(item=>{
        const linked = account?.connections.find(row=>row.provider===item.id)
        return <div key={item.id} className="byok-row">
          <div className="byok-identity">
            <img src={'/competitors/'+item.domain+'.png'} alt="" width="34" height="34"/>
            <div><strong>{item.name}</strong><small>{item.description}</small></div>
          </div>
          {linked && <>
            <div className="byok-status" data-stale={!!linked.stale}>
              {demo?ui("Demo"):linked.stale?ui("Last known"):ui("Connected")}
              <small>{checked.format(new Date(linked.checked))}</small>
            </div>
            <div className="byok-amount">
              <strong>{linked.balance===null?ui("Unavailable"):<Money cents={linked.balance*100} original={dollars.format(linked.balance)}/>}</strong>
              <small>{linked.allowance?ui("Key allowance"):ui("Balance")}</small>
            </div>
          </>}
          <div className="byok-actions">
            {linked && <button className="byok-btn" disabled={disabled} title={ui("Refresh balance")} aria-label={'Refresh '+item.name+' balance'}
              onClick={()=>save({action:'refresh',provider:item.id})}><Icon name="repeat"/></button>}
            <button className="byok-btn" disabled={disabled} aria-haspopup="dialog"
              aria-label={(linked?'Manage ':'Connect ')+item.name} onClick={()=>{setError('');setEditing(item)}}>
              {!linked && <Icon name="plus"/>}{linked?ui("Manage"):ui("Connect")}
            </button>
          </div>
        </div>
      })}
    </div>
    {demo ? <footer><a href="/agent"><Icon name="routing"/>{ui("Try automatic routing in Régie")}</a></footer> : <>
    <h2><Icon name="routing"/>{ui("Routing preferences")}<span>{ui("Preview")}</span></h2>
    <p>{ui("Save a default provider or override it per Esquisse key. Live requests still use Esquisse.")}</p>
    <div className="byok-list">
      <div className="byok-route"><strong>{ui("Default provider")}</strong>{route('default','Default provider')}</div>
      {account?.keys.map(key=><div key={key.id} className="byok-route">
        <div><strong>{key.label}</strong><small>{key.prefix}…</small></div>
        {route(key.id,'Provider for '+key.label)}
      </div>)}
    </div>
    <footer><a href="/more/api?view=keys"><Icon name="keys"/>{ui("Manage API keys")}</a><span role="status">{busy?ui("Updating…"):notice}</span></footer>
    </>}
    {dialogs}
  </div>
}

function ProviderDialog({item,connected,signedIn,busy,error,save,signIn,close,demo}:{
  demo:boolean
  item:Provider;connected:boolean;signedIn:boolean;busy:string;error:string
  save:(change:Record<string,string>)=>void; signIn:()=>void; close:()=>void
}) {
  const ui=useCopy()
  const dialog = useRef<HTMLDialogElement>(null)
  const [remove,setRemove] = useState(false)
  useEffect(()=>{dialog.current?.showModal()},[])
  const title = remove?'Disconnect ':connected?'Manage ':'Connect '
  return <dialog ref={dialog} className="byok-dialog" aria-labelledby="byok-title" onCancel={e=>{if(busy)e.preventDefault()}} onClose={close}>
    <h2 id="byok-title"><img src={'/competitors/'+item.domain+'.png'} alt="" width="32" height="32"/>{title}{item.name}
      <button disabled={!!busy} aria-label={ui("Close")} onClick={close}><Icon name="close"/></button>
    </h2>
    {demo ? <p>{ui("Public demo · This sample connection stays in your browser. No real key or credits are used.")}</p> :
      remove ? <p>{ui("This removes the saved key and its routing preferences from Esquisse. The key stays active at")} {item.name}.</p> :
      <p>{item.hint}</p>}
    {error && <p role="alert">{error}</p>}
    {demo ? <footer><a href="/agent">{ui("Open Régie")}</a><button className="api-create" onClick={()=>save({provider:item.id,action:connected?'disconnect':'connect'})}>{connected?ui("Remove demo"):ui("Connect demo")}</button></footer> :
      !signedIn ? <button className="api-create" onClick={signIn}>{ui("Sign in to connect")}</button> :
      remove ? <footer><button disabled={!!busy} onClick={()=>setRemove(false)}>{ui("Cancel")}</button>
        <button className="byok-danger" disabled={!!busy} onClick={()=>save({action:'disconnect',provider:item.id})}>{ui("Confirm disconnect")}</button></footer> :
      <form autoComplete="off" onSubmit={event=>{
        event.preventDefault()
        const input = event.currentTarget.elements.namedItem('secret') as HTMLInputElement
        save({action:'connect',provider:item.id,secret:input.value})
        input.value=''
      }}>
        <label>{connected?ui("New API key"):'API key'}
          <input required name="secret" type="password" autoComplete="new-password" minLength={8} maxLength={2048}
            disabled={!!busy} placeholder={'Paste your '+item.name+' key'}/>
        </label>
        <small>{ui("Esquisse verifies your balance and encrypts the key on the server. Connecting is free.")}</small>
        <footer>{connected && <button className="byok-danger" type="button" disabled={!!busy} onClick={()=>setRemove(true)}>{ui("Disconnect")}</button>}
          <button className="api-create" disabled={!!busy}>{busy?ui("Verifying…"):connected?ui("Replace key"):ui("Verify & connect")}</button>
        </footer>
      </form>}
  </dialog>
}
