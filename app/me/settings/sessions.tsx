import { useLanguage } from '../../language'
import { useCopy } from '../../i18n'
import { useEffect, useState } from 'react'
import { authClient } from '../../../lib/auth-client'
import { AccountIcon } from '../../account-icon'
import { AuthDialog } from '../../auth-dialog'
import { Panel, Refresh } from './panels'

type Session = NonNullable<Awaited<ReturnType<typeof authClient.listSessions>>['data']>[number]
type AppKey = {id:string; label:string; created_at:string; expires_on:string|null; expires_at:string|null}

function device(agent:string) {
  const match = /(Edg|Firefox|FxiOS|CriOS|Chrome|Version)\/(\d+)/g
  const browsers = Array.from(agent.matchAll(match))
  const browser = browsers.find(m=>m[1]==='Edg') ?? browsers[0]
  const names:Record<string,string> = {Edg:'Edge',FxiOS:'Firefox',CriOS:'Chrome',Version:'Safari'}
  const os = /Android/.test(agent)?'Android':/iPhone|iPad/.test(agent)?'iOS':/Windows/.test(agent)?'Windows':/Macintosh/.test(agent)?'macOS':/Linux/.test(agent)?'Linux':''
  return {os, mobile:/Android|iPhone|iPad|Mobile/.test(agent), browser:browser ? (names[browser[1]]??browser[1])+' '+browser[2] : ''}
}

function relative(date:Date, locale:string, now:string) {
  const seconds = Math.max(0, Math.floor((Date.now()-new Date(date).getTime())/1000))
  const format = new Intl.RelativeTimeFormat(locale)
  if (seconds<60) return now
  if (seconds<3600) return format.format(-Math.floor(seconds/60),'minute')
  if (seconds<86400) return format.format(-Math.floor(seconds/3600),'hour')
  return format.format(-Math.floor(seconds/86400),'day')
}

export function Sessions({session,fr}:{session:Session;fr:boolean}) {
  const ui=useCopy()
  const current=session.id
  const locale=useLanguage()
  const t=useCopy()
  const [rows,setRows]=useState<Session[]>()
  const [revision,setRevision]=useState(0)
  const [error,setError]=useState(false)
  const [busy,setBusy]=useState(false)
  const [info,setInfo]=useState(true)
  const [includeCurrent,setIncludeCurrent]=useState(false)
  const [needsLogin,setNeedsLogin]=useState(false)
  const [login,setLogin]=useState(false)
  useEffect(()=>{
    let active=true
    setRows(undefined);setError(false);setIncludeCurrent(false);setNeedsLogin(false)
    authClient.listSessions().then(result=>{
      if(!active)return
      if(result.error?.code==='SESSION_NOT_FRESH')setNeedsLogin(true)
      else if(result.error)setError(true)
      else setRows(result.data)
    }).catch(()=>{if(active)setError(true)})
    return ()=>{active=false}
  },[current,revision])

  async function revoke(session?:Session) {
    const here = session ? session.id===current : includeCurrent
    const question = session ? (here?t('Sign out of this device?','Déconnecter cet appareil ?'):t('Revoke this session?','Révoquer cette session ?'))
      : here?t('Sign out of every device, including this one?','Déconnecter tous les appareils, y compris celui-ci ?')
      : t('Sign out all other devices?','Déconnecter tous les autres appareils ?')
    if(!window.confirm(question))return
    setBusy(true);setError(false)
    try {
      const result = session ? (here ? await authClient.signOut() : await authClient.revokeSession({token:session.token}))
        : here ? await authClient.revokeSessions() : await authClient.revokeOtherSessions()
      if(result.error)throw Error()
      if(here) window.location.assign('/')
      else setRevision(n=>n+1)
    } catch {setError(true)} finally {setBusy(false)}
  }

  return <div className="ms-sessions">
    <header className="ms-page-header">
      <div><h1>{t('All sessions','Toutes les sessions')}</h1><p>{t('Manage the devices signed in to your account','Gère les appareils connectés à ton compte')}</p></div>
      <Refresh fr={fr} busy={busy||(!rows&&!error&&!needsLogin)} onClick={()=>setRevision(n=>n+1)}/>
    </header>
    {info && <div className="ms-session-tip">
      <span className="ms-tile"><AccountIcon name="info"/></span>
      <div><strong>{t('These devices are signed in to your account.','Ces appareils sont connectés à ton compte.')}</strong>
        <p>{t('Revoke any sessions you don’t recognize.','Révoque les sessions que tu ne reconnais pas.')}</p></div>
      <button aria-label={t('Dismiss','Fermer')} onClick={()=>setInfo(false)}>×</button>
    </div>}
    <Panel title={t('Active sessions','Sessions actives')} icon="device" count={rows?.length}>
      {error && <p className="ms-empty" role="alert">{t('Could not update sessions. Try refreshing.','Impossible d’actualiser les sessions. Réessaie.')}</p>}
      {needsLogin && <div className="ms-login-note">
        <span>{t('Sign in again to see and manage your other devices.','Reconnecte-toi pour voir et gérer tes autres appareils.')}</span>
        <button onClick={()=>setLogin(true)}>{t('Sign in again','Se reconnecter')}</button>
      </div>}
      {login && <AuthDialog close={()=>setLogin(false)}/>}
      {!rows && !error && !needsLogin && <p className="ms-empty" role="status">{t('Loading…','Chargement…')}</p>}
      {(rows||needsLogin||error) && <div className="ms-surface">
        <table className="ms-grid"><thead><tr>
          <th>{t('Device','Appareil')}</th><th>{t('Location','Emplacement')}</th><th>{t('Last active','Dernière activité')}</th><th aria-label={ui("Actions")}/>
        </tr></thead>
        <tbody>{(rows??[session]).slice().sort((a,b)=>Number(b.id===current)-Number(a.id===current)||+new Date(b.updatedAt)-+new Date(a.updatedAt)).map(s=>{
          const here=s.id===current
          const d=device(s.userAgent??'')
          const local=/^(::ffff:)?127\.0\.0\.1$|^::1$/.test(s.ipAddress??'')
          return <tr key={s.id}>
            <td><div className="ms-device"><AccountIcon name={d.mobile?'phone':'device'}/>
              <div><strong>{d.os||t('Device','Appareil')}</strong>{here && <span className="ms-here">{t('This device','Cet appareil')}</span>}
                {d.browser && <small>{d.browser}</small>}</div></div></td>
            <td><strong>{local?t('Local network','Réseau local'):s.ipAddress?t('IP address','Adresse IP'):t('Unavailable','Indisponible')}</strong><small>{s.ipAddress}</small></td>
            <td><time className={here?'ms-active':''} title={new Date(s.updatedAt).toLocaleString(locale)}>{here?t('Active now','En ligne'):relative(s.updatedAt,locale,t('Just now','À l’instant'))}</time></td>
            <td><button className="ms-revoke" disabled={busy} onClick={()=>revoke(s)}>{t('Revoke','Révoquer')}</button></td>
          </tr>
        })}</tbody></table>
      </div>}
    </Panel>
    <Panel title={t('Revoke all devices','Déconnexion des appareils')} icon="shield">
      <div className="ms-surface ms-bulk">
        <div><h2>{includeCurrent?t('Revoke all sessions','Révoquer toutes les sessions'):t('Revoke all other sessions','Révoquer les autres sessions')}</h2>
          <p>{includeCurrent?t('Every device will be signed out.','Tous les appareils seront déconnectés.'):t('Every device except this one will be signed out.','Tous les appareils sauf celui-ci seront déconnectés.')}</p>
          <label><input type="checkbox" checked={includeCurrent} disabled={busy||!rows} onChange={e=>setIncludeCurrent(e.target.checked)}/>{t('Also revoke the current session','Inclure la session actuelle')}</label>
        </div>
        <button className="ms-revoke" disabled={busy||!rows?.some(s=>includeCurrent||s.id!==current)} onClick={()=>revoke()}>{t('Revoke all','Tout révoquer')}</button>
      </div>
    </Panel>
    <ConnectedApps revision={revision} fr={fr}/>
  </div>
}

function ConnectedApps({revision,fr}:{revision:number;fr:boolean}) {
  const ui=useCopy()
  const locale=useLanguage()
  const t=useCopy()
  const [keys,setKeys]=useState<AppKey[]>()
  const [error,setError]=useState(false)
  const [busy,setBusy]=useState(false)
  useEffect(()=>{
    const abort=new AbortController()
    setError(false);setKeys(undefined)
    fetch('/api/account/keys',{cache:'no-store',signal:abort.signal}).then(async response=>{
      if(!response.ok)throw Error()
      const {keys}:{keys:AppKey[]}=await response.json()
      const today=new Date().toISOString().slice(0,10)
      if(!abort.signal.aborted)setKeys(keys.filter(k=>(!k.expires_on||k.expires_on>=today)&&(!k.expires_at||Date.parse(k.expires_at)>Date.now())))
    }).catch(()=>{if(!abort.signal.aborted)setError(true)})
    return ()=>abort.abort()
  },[revision])

  async function revoke(targets:AppKey[]) {
    const names=targets.map(k=>k.label).join(', ')
    if(!window.confirm(t('Permanently revoke these API keys? Apps that use them will lose access.','Révoquer définitivement ces clés API ? Les applications qui les utilisent perdront leur accès.')+'\n'+names))return
    setBusy(true);setError(false)
    try {
      for (const {id} of targets) {
        const response=await fetch('/api/account/keys',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})})
        if(!response.ok&&response.status!==404)throw Error()
        setKeys(previous=>previous?.filter(k=>k.id!==id))
      }
    } catch {setError(true)} finally {setBusy(false)}
  }
  const date=(value:string)=>new Date(value).toLocaleDateString(locale,{day:'numeric',month:'short',year:'numeric',timeZone:value.length===10?'UTC':undefined})
  return <Panel title={t('Connected apps','Applications connectées')} icon="plug" count={keys?.length}
    action={<a href="/more/api?view=keys">{t('Manage API keys','Gérer les clés API')}</a>}>
    <div className="ms-surface">
      {error && <p className="ms-empty" role="alert">{t('Unable to update API keys. Refresh to retry.','Impossible de mettre à jour les clés API. Actualise la page.')}</p>}
      {!keys && !error && <p className="ms-empty" role="status">{t('Loading…','Chargement…')}</p>}
      {keys && <><table className="ms-grid"><thead><tr><th>{t('App · API key','Application · Clé API')}</th><th>{t('Created','Création')}</th><th>{t('Expires','Expiration')}</th><th aria-label={ui("Actions")}/></tr></thead>
        <tbody>{keys.map(k=><tr key={k.id}>
          <td><div className="ms-device"><AccountIcon name="keys"/><strong>{k.label}</strong></div></td>
          <td data-label={t('Created','Création')}>{date(k.created_at)}</td><td data-label={t('Expires','Expiration')}>{k.expires_at||k.expires_on?date((k.expires_at||k.expires_on)!):t('Never','Jamais')}</td>
          <td><button className="ms-revoke" disabled={busy} onClick={()=>revoke([k])}>{t('Revoke','Révoquer')}</button></td>
        </tr>)}</tbody></table>
        {!keys.length && <p className="ms-empty">{t('No active API keys.','Aucune clé API active.')}</p>}
        <footer className="ms-app-footer"><AccountIcon name="info"/>{t('Revoke any API keys you don’t recognize.','Révoque les clés API que tu ne reconnais pas.')}
          <button className="ms-revoke" disabled={!keys.length||busy} onClick={()=>revoke(keys)}>{t('Revoke all','Tout révoquer')}</button></footer>
      </>}
    </div>
  </Panel>
}
