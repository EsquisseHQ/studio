'use client'

import { useEffect, useRef, useState } from 'react'
import { authClient } from '../lib/auth-client'
import { AuthDialog } from './auth-dialog'
import { profileUsername } from './profile/username'
import { AccountIcon } from './account-icon'
import { CurrencyPicker, type Code } from './currency-picker'
import { LanguagePicker } from './language-picker'
import { useLanguage, saveLanguage, translator } from './language'
import { BalanceAmount, BalanceRing, BalanceReference, useWallet } from './account-balance'
import { BalanceTopUp } from './balance-top-up'
import { InterfaceDemo } from './interface-demo'
import type { useAppearance } from './appearance-settings'

import { useDisplay, saveDisplayCurrency } from './display-currency'

function AccountUsername({user}:{user:{id:string;name:string}}) {
  // Read when the menu opens so edits made on the profile are picked up immediately.
  const [username]=useState(()=>{
    try{return JSON.parse(localStorage.getItem('esquisse.portfolio.'+user.id)??'{}').details?.username}
    catch{return undefined}
  })
  return <small>@{profileUsername(user.name,username)}</small>
}

export function AccountMenu({appearance:settings}:{appearance:ReturnType<typeof useAppearance>}) {
  const {data:session, isPending, error:sessionError} = authClient.useSession()
  const [authOpen, setAuthOpen] = useState(false)
  const [funding, setFunding] = useState(false)
  const {look,save,failed}=settings
  const {code:unit,quote}=useDisplay()
  const [mode,setMode]=useState<'hover'|'pinned'|null>(null)
  const open=mode!==null
  const closeTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
  function cancelClose(){clearTimeout(closeTimer.current)}
  function closeMenu(){cancelClose();setMode(null)}
  useEffect(()=>()=>clearTimeout(closeTimer.current),[])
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
  const {wallet,ratio,demo}=useWallet(session?.user.id,open,true)
  const ring=(session||demo)?<BalanceRing ratio={ratio}/>:null

  useEffect(() => {
    if (!open) return
    function outside(event:PointerEvent) {
      if (!root.current?.contains(event.target as Node)) closeMenu()
    }
    function escape(event:KeyboardEvent) {
      if (event.key === 'Escape') { closeMenu(); trigger.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])

  function saveCurrency(value:Code) {
    const saved=saveDisplayCurrency(value)
    setError(saved?'':t('Could not save your settings.'))
    return saved
  }
  function showAppearance() {
    setError('')
    closeMenu()
    setAppearance(true)
  }


  return <div className="account-wrap" ref={root}
    onPointerEnter={cancelClose}
    onPointerLeave={e=>{
      if(e.pointerType!=='mouse'||mode!=='hover')return
      cancelClose()
      closeTimer.current=setTimeout(()=>{
        if(!root.current?.querySelector(':focus-visible'))setMode(current=>current==='hover'?null:current)
      },160)
    }}
    onBlur={e => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) closeMenu()
  }}>
    {!session && !isPending && !sessionError && <button type="button" className="auth-entry" aria-label={t('Sign in')} title={t('Sign in')} onClick={() => {closeMenu(); setAuthOpen(true)}}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M3 12h12m-5-5 5 5-5 5"/>
      </svg><span>{t('Sign in')}</span>
    </button>}
    {authOpen && <AuthDialog close={() => setAuthOpen(false)} />}
    <button type="button" ref={trigger} className="account-action" aria-label={t('Account')}
      aria-expanded={open} aria-controls="account-panel"
      onPointerEnter={e=>{
        if(e.pointerType==='mouse'&&!open&&!authOpen&&!appearance&&!funding)setMode('hover')
      }}
      onClick={()=>{cancelClose();setMode(mode==='pinned'?null:'pinned')}}>{avatar}{ring}</button>
    {open && <section className="account-panel" id="account-panel" aria-label={t('Account menu')} lang={language}>
        <a className="account-identity account-head" href={session?'/profile':undefined}>
          <span className="account-avatar">{avatar}{ring}</span><span className="account-name"><strong>{displayName}</strong>
          {session && <AccountUsername key={session.user.id} user={session.user}/>}</span>{session && <AccountIcon name="chevron"/>}</a>
        <div className="account-money">
          <div className="account-balance">
            <AccountIcon name="wallet"/><strong>{wallet?.studio&&wallet.studio!=='live'?(fr?'Solde de test':'Test balance'):t('Balance')}</strong>
            {!!wallet?.reference&&<BalanceReference wallet={wallet} currency={unit} language={language}/>}
            <output aria-label={t('Balance')}><BalanceAmount wallet={wallet}/></output>
          </div>
          <div className="account-dots" aria-hidden="true"><i style={{transform:'scaleX('+ratio+')'}}/></div>
          <CurrencyPicker value={unit} language={language} displayDate={quote.date} change={saveCurrency}/>
          <button type="button" className="account-fund" aria-haspopup={wallet?.studio?undefined:'dialog'} onClick={()=>{closeMenu();if(wallet?.studio)location.assign('/top-up');else setFunding(true)}}>
            <AccountIcon name="wallet"/>{t('Top up balance')}<span aria-hidden="true">+</span>
          </button>
        </div>
        {wallet?.hasStudio&&<a href="/top-up"><AccountIcon name="wallet"/>{fr?'Solde Studio':'Studio balance'}</a>}
        {session && <><a href="/profile"><AccountIcon name="profile"/>{t('View profile')}</a>
        <a href="/more/api?view=keys"><AccountIcon name="keys"/>{t('API keys')}</a>
        <a href="/me/settings"><AccountIcon name="settings"/>{t('Manage Account')}</a></>}
        <a href="/creator-hub/help-center" target="_blank" rel="noopener noreferrer" onClick={()=>closeMenu()}><AccountIcon name="help"/>{t('Help Center')}</a>
        <a href="/affiliate" onClick={()=>closeMenu()}><AccountIcon name="affiliate"/>{t('Earn with Esquisse')}</a>
        <a href="/join-community" target="_blank" rel="noopener noreferrer" onClick={()=>closeMenu()}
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
    {funding && <BalanceTopUp balance={wallet?.balance} fr={fr} signedIn={!!session} close={()=>{setFunding(false);trigger.current?.focus()}}/>}
    {appearance && <InterfaceDemo language={language} look={look} save={save} error={failed?t('Could not save your settings.'):''}
      close={()=>{setAppearance(false);trigger.current?.focus()}}/>}
  </div>
}
