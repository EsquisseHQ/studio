'use client'

import { useEffect, useRef, useState } from 'react'
import { authClient } from '../lib/auth-client'
import { AuthDialog } from './auth-dialog'

const currencies = { USD:'US dollar', BTC:'Bitcoin', USDT:'Tether', EUR:'Euro' }
const defaultLook = { accent:'violet', surface:'graphite', layout:'studio' }
const defaults = { ...defaultLook, currency:'EUR', language:'en' }
type Settings = typeof defaults
type Panel = 'profile' | 'manage' | 'appearance'
const keyFor = (key:keyof Settings) => 'esquisse.profile.' + key

function readSettings(): Settings {
  const settings = {...defaults}
  for (const key of Object.keys(defaults) as (keyof Settings)[]) {
    settings[key] = localStorage.getItem(keyFor(key)) ?? defaults[key]
  }
  if (!Object.hasOwn(currencies, settings.currency)) settings.currency = 'EUR'
  return settings
}

function applyLook({accent, surface, layout}:Settings) {
  Object.assign(document.documentElement.dataset, {accent, surface, layout})
}

export function AccountMenu() {
  const {data:session, isPending, error:sessionError} = authClient.useSession()
  const [authOpen, setAuthOpen] = useState(false)
  const [settings, setSettings] = useState(defaults)
  const [open, setOpen] = useState(false)
  const [panel, setPanel] = useState<Panel>('profile')
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const fr = settings.language === 'fr'
  const t = (english:string, french:string) => fr ? french : english
  const displayName = session?.user.name || t('Guest','Invité')
  const avatar = session ? Array.from(displayName)[0].toUpperCase() :
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.3"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>
  const currency = settings.currency
  const balance = currency === 'EUR' || currency === 'USD'
    ? new Intl.NumberFormat(fr ? 'fr-FR' : 'en-US', {style:'currency', currency}).format(0)
    : '0 ' + currency

  useEffect(() => {
    function sync() {
      try {
        const next = readSettings()
        applyLook(next)
        setSettings(next)
      } catch { /* Use local defaults when storage is unavailable. */ }
    }
    sync()
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  useEffect(() => {
    if (!open) return
    function outside(event:PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    function escape(event:KeyboardEvent) {
      if (event.key === 'Escape') { setOpen(false); trigger.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])

  function save(patch:Partial<Settings>) {
    try {
      for (const [key,value] of Object.entries(patch)) localStorage.setItem(keyFor(key as keyof Settings), value)
      const next = readSettings()
      applyLook(next)
      setSettings(next)
      setError('')
      return true
    } catch {
      setError(t('This browser could not save your settings.', 'Ce navigateur ne peut pas enregistrer tes préférences.'))
      return false
    }
  }
  function show(next:Panel) {
    setDraft(session?.user.name ?? '')
    setPanel(next)
    setError('')
    setOpen(false)
    dialog.current?.showModal()
  }
  const title = panel === 'appearance' ? t('Customize interface','Modifier l’interface') :
    panel === 'manage' ? t('Manage Account','Gérer le compte') : t('Your profile','Ton profil')

  return <div className="account-wrap" ref={root} onBlur={e => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
  }}>
    {!session && !isPending && !sessionError && <button type="button" className="auth-entry" onClick={() => {setOpen(false); setAuthOpen(true)}}>{t('Sign in','Se connecter')}</button>}
    {authOpen && <AuthDialog close={() => setAuthOpen(false)} />}
    <button type="button" ref={trigger} className="account-action" aria-label="Account" title={t('Account','Compte')}
      aria-expanded={open} aria-controls="account-panel" onClick={() => setOpen(!open)}>{avatar}</button>
    {open && <section className="account-panel" id="account-panel" aria-label={t('Account menu','Menu du compte')} lang={settings.language}>
        <div className="account-identity"><span className="account-avatar">{avatar}</span><div><strong>{displayName}</strong>
          {session && <small>{session.user.email}</small>}</div></div>
        <div className="account-money">
          <strong>{t('Money','Solde')}</strong><output aria-label={t('Balance','Solde')}>{balance}</output>
          <label>{t('Currency','Devise')}<select aria-label={t('Currency','Devise')} value={currency} onChange={e => save({currency:e.target.value})}>
            {Object.entries(currencies).map(([code,label]) => <option value={code} key={code}>{code} · {label}</option>)}
          </select></label>
        </div>
        {session && <><button type="button" onClick={() => show('profile')}>{t('View profile','Voir le profil')}</button>
        <a href="/more/api">{t('API keys','Clés API')}</a>
        <button type="button" onClick={() => show('manage')}>{t('Manage Account','Gérer le compte')}</button></>}
        <a href="https://github.com/EsquisseHQ/studio/wiki">{t('Help Center','Centre d’aide')}</a>
        <div className="account-planned">{t('Affiliate program','Programme d’affiliation')}<small>{t('Planned','À venir')}</small></div>
        <a href="https://github.com/EsquisseHQ/studio/discussions">{t('Join Community','Rejoindre la communauté')}</a>
        <label className="account-language">{t('Language','Langue')}<select aria-label={t('Account menu language','Langue du menu compte')} value={settings.language} onChange={e => save({language:e.target.value})}>
          <option value="en">English</option><option value="fr">Français</option>
        </select></label>
        <button type="button" onClick={() => show('appearance')}>{t('Customize interface','Modifier l’interface')}</button>
        {session && <button type="button" className="account-end" onClick={async () => {
          try {
            if ((await authClient.signOut()).error) throw Error()
            window.location.reload()
          } catch { setError('Could not sign out. Please try again.') }
        }}>{t('Sign out','Se déconnecter')}</button>}
      {error && <p role="alert">{error}</p>}
    </section>}
    <dialog className="profile-dialog account-dialog" ref={dialog} lang={settings.language} aria-labelledby="account-title"
      onClose={() => trigger.current?.focus()} onClick={e => { if (e.target === dialog.current) dialog.current.close() }}>
      <div className="account-dialog-inner">
        <div className="profile-title"><h2 id="account-title">{title}</h2>
          <button type="button" aria-label={t('Close','Fermer')} onClick={() => dialog.current?.close()}>×</button></div>
        {panel === 'appearance' ? <>
          {([
            ['accent',t('Accent color','Couleur d’accent'),[['violet','Violet'],['mint',t('Mint','Menthe')],['amber',t('Amber','Ambre')]]],
            ['surface',t('Background','Fond'),[['graphite','Graphite'],['black',t('Black','Noir')],['slate',t('Slate','Ardoise')]]],
            ['layout',t('Page layout','Présentation'),[['studio','Studio'],['focused',t('Focused','Centrée')]]]
          ] as const).map(([key,label,choices]) => <fieldset key={key}><legend>{label}</legend>
            <div className="appearance-options">{choices.map(([value,text]) => <button type="button" key={value} aria-pressed={settings[key] === value}
              onClick={() => save({[key]:value})}>{key === 'accent' && <i data-swatch={value}/>} {text}</button>)}</div>
          </fieldset>)}
          <button className="account-reset" type="button" onClick={() => save(defaultLook)}>{t('Restore default appearance','Rétablir le style d’origine')}</button>
        </> : panel === 'manage' ? <form onSubmit={async e => {
          e.preventDefault()
          if (!draft.trim()) return
          try {
            if ((await authClient.updateUser({name:draft.trim()})).error) throw Error()
            dialog.current?.close()
          } catch { setError('Could not save your display name.') }
        }}>
          <label htmlFor="display-name">{t('Display name','Nom affiché')}</label>
          <input id="display-name" value={draft} onChange={e => setDraft(e.target.value)} required maxLength={48} autoComplete="nickname" />
          <button className="primary-light">{t('Save profile','Enregistrer le profil')}</button>
        </form> : <>
          <div className="account-identity"><span className="account-avatar">{avatar}</span><div><strong>{displayName}</strong><small>{session?.user.email}</small></div></div>
          <a className="quiet-link" href="/image?view=mine">{t('My renders','Mes créations')}</a>
          <button className="primary-light" type="button" onClick={() => setPanel('manage')}>{t('Edit profile','Modifier le profil')}</button>
        </>}
        {error && <p role="alert">{error}</p>}
      </div>
    </dialog>
  </div>
}
