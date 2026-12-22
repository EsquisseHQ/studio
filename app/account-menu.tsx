'use client'

import { useEffect, useRef, useState } from 'react'
import { authClient } from '../lib/auth-client'
import { AuthDialog } from './auth-dialog'
import { AccountIcon } from './account-icon'
import { currencies, CurrencyPicker } from './currency-picker'
import { LanguagePicker } from './language-picker'
import { useLanguage, saveLanguage, translator } from './language'
import { BalanceTopUp } from './balance-top-up'
import { InterfaceDemo } from './interface-demo'
import { useAppearance } from './appearance-settings'

const currencyKey='esquisse.profile.currency'

export function AccountMenu() {
  const {data:session, isPending, error:sessionError} = authClient.useSession()
  const [authOpen, setAuthOpen] = useState(false)
  const [funding, setFunding] = useState(false)
  const {look,save,failed}=useAppearance()
  const [currency,setCurrency]=useState('EUR')
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [appearance, setAppearance] = useState(false)
  const language = useLanguage()
  const fr = language === 'fr'
  const t = translator(language)
  const displayName = session?.user.name || t('Guest')
  const avatar = session ? Array.from(displayName)[0].toUpperCase() :
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.3"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>
  const balance = currency === 'EUR' || currency === 'USD'
    ? new Intl.NumberFormat(language, {style:'currency', currency}).format(0)
    : '0 ' + currency

  useEffect(() => {
    function sync() {
      try {
        const value=localStorage.getItem(currencyKey)
        setCurrency(value && Object.hasOwn(currencies,value)?value:'EUR')
      } catch { /* Use local defaults when storage is unavailable. */ }
    }
    sync()
    window.addEventListener('storage', sync)
    return () => { window.removeEventListener('storage', sync) }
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

  function saveCurrency(value:string) {
    try {
      localStorage.setItem(currencyKey,value)
      setCurrency(value)
      setError('')
      return true
    } catch {
      setError(t('Could not save your settings.'))
      return false
    }
  }
  function showAppearance() {
    setError('')
    setOpen(false)
    setAppearance(true)
  }


  return <div className="account-wrap" ref={root} onBlur={e => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
  }}>
    {!session && !isPending && !sessionError && <button type="button" className="auth-entry" onClick={() => {setOpen(false); setAuthOpen(true)}}>{t('Sign in')}</button>}
    {authOpen && <AuthDialog close={() => setAuthOpen(false)} />}
    <button type="button" ref={trigger} className="account-action" aria-label={t('Account')} title={t('Account')}
      aria-expanded={open} aria-controls="account-panel" onClick={() => setOpen(!open)}>{avatar}</button>
    {open && <section className="account-panel" id="account-panel" aria-label={t('Account menu')} lang={language}>
        <a className="account-identity account-head" href={session?'/profile':undefined}>
          <span className="account-avatar">{avatar}</span><span className="account-name"><strong>{displayName}</strong>
          {session && <small>{session.user.email}</small>}</span>{session && <AccountIcon name="chevron"/>}</a>
        <div className="account-money">
          <div className="account-balance"><AccountIcon name="wallet"/><strong>{t('Balance')}</strong><output aria-label={t('Balance')}>{balance}</output></div>
          <div className="account-dots" aria-hidden="true"/>
          <CurrencyPicker value={currency} language={language} change={saveCurrency}/>
          <button type="button" className="account-fund" aria-haspopup="dialog" onClick={()=>{setOpen(false);setFunding(true)}}>
            <AccountIcon name="wallet"/>{t('Top up balance')}<span aria-hidden="true">+</span>
          </button>
        </div>
        {session && <><a href="/profile"><AccountIcon name="profile"/>{t('View profile')}</a>
        <a href="/more/api?view=keys"><AccountIcon name="keys"/>{t('API keys')}</a>
        <a href="/me/settings"><AccountIcon name="settings"/>{t('Manage Account')}</a></>}
        <a href="/creator-hub/help-center" target="_blank" rel="noopener noreferrer" onClick={()=>setOpen(false)}><AccountIcon name="help"/>{t('Help Center')}</a>
        <a href="/affiliate" onClick={()=>setOpen(false)}><AccountIcon name="affiliate"/>{t('Affiliate program')}</a>
        <a href="/join-community" target="_blank" rel="noopener noreferrer" onClick={()=>setOpen(false)}
          title="Discord · Esquisse">
          <img className="account-discord" src="/connector-icons/discord-icon.svg" alt="" width="16" height="13"/>
          {t('Join Community')}
        </a>
        <LanguagePicker language={language} change={next=>{
          const saved=saveLanguage(next)
          setError(saved?'':t('Could not save your settings.'))
          return saved
        }}/>
        <button type="button" onClick={showAppearance} aria-haspopup="dialog"><AccountIcon name="appearance"/>{t('Customize interface')}<span className="interface-wip" aria-hidden="true">WIP</span></button>
        {session && <button type="button" className="account-end" onClick={async () => {
          try {
            if ((await authClient.signOut()).error) throw Error()
            window.location.reload()
          } catch { setError(t('Could not sign out. Please try again.')) }
        }}><AccountIcon name="exit"/>{t('Sign out')}</button>}
      {error && <p role="alert">{error}</p>}
    </section>}
    {funding && <BalanceTopUp fr={fr} signedIn={!!session} close={()=>{setFunding(false);trigger.current?.focus()}}/>}
    {appearance && <InterfaceDemo language={language} look={look} save={save} error={failed?t('Could not save your settings.'):''}
      close={()=>{setAppearance(false);trigger.current?.focus()}}/>}
  </div>
}
