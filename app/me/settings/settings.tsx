'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useLanguage } from '../../language'
import { authClient } from '../../../lib/auth-client'
import { AccountIcon } from '../../account-icon'
import { AuthDialog } from '../../auth-dialog'
import { BalanceTopUp } from '../../balance-top-up'
import { activity, useReport } from '../../more/api/analytics'
import { Subscription } from './subscription'
import { Usage } from './usage'
import { Sessions } from './sessions'
import { Personal } from './personal'

const links=[
  ['profile','Personal profile','Profil personnel','profile'],
  ['sessions','All sessions','Toutes les sessions','device'],
  ['subscription','Subscription','Abonnement','card'],
  ['usage','Usage','Utilisation','usage']
] as const
type Section=typeof links[number][0]
const href=(section:Section)=>section==='profile'?'/me/settings':'/me/settings?view='+section

export function AccountSettings({section}:{section:Section}) {
  const {data,isPending,error}=authClient.useSession()
  const fr = useLanguage()==='fr'
  const [login,setLogin]=useState(false)
  if(isPending)return <main className="ms-gate" aria-busy="true">…</main>
  if(!data)return <main className="ms-gate"><h1>{fr?'Gérer le compte':'Manage account'}</h1>{error?<p role="alert">{fr?'Compte indisponible.':'Account unavailable.'}</p>:<button onClick={()=>setLogin(true)}>{fr?'Se connecter':'Sign in'}</button>}{login && <AuthDialog close={()=>setLogin(false)}/>}</main>
  return <Workspace key={data.user.id} account={data} section={section} fr={fr}/>
}

type Account=NonNullable<ReturnType<typeof authClient.useSession>['data']>
function Workspace({account,section,fr}:{account:Account;section:Section;fr:boolean}) {
  const t=(en:string,french:string)=>fr?french:en
  const [fund,setFund]=useState(false)
  const [signoutError,setSignoutError]=useState(false)
  const count=30
  const today=new Date().toISOString().slice(0,10)
  const period={start:new Date(Date.parse(today)-(count-1)*86400000).toISOString().slice(0,10),end:today}
  const report=useReport(section==='profile'?account.user.id:undefined,period)
  const money=(cents:number)=>new Intl.NumberFormat(fr?'fr-FR':'en-US',{style:'currency',currency:'USD'}).format(cents/100)
  const rows=report.data?.rows??[]
  const balance=report.data?money(report.data.balance):'—'
  const buckets=activity(rows,period)
  const max=Math.max(1,...buckets.map(b=>b.cents))
  const chart=<div className="ms-chart" aria-label={t('API spending by day','Dépenses API par jour')}>{buckets.map(b=><i key={b.label} title={b.label+' · '+money(b.cents)} style={{height:Math.max(3,100*b.cents/max)+'%'}}/>)}</div>
  return <div className="ms-layout" lang={fr?'fr':'en'}><aside className="ms-sidebar"><small>{t(account.user.name+'’s workspace','Espace de '+account.user.name)}</small><nav aria-label={t('Account settings','Réglages du compte')}>{links.map(([id,en,french,icon])=><Link key={id} href={href(id)} aria-current={section===id?'page':undefined}><i data-section={id}><AccountIcon name={icon}/></i>{t(en,french)}</Link>)}</nav>
    <button className="ms-signout" onClick={async()=>{try{if((await authClient.signOut()).error)throw Error();window.location.assign('/')}catch{setSignoutError(true)}}}><AccountIcon name="exit"/>{t('Sign out','Se déconnecter')}</button>{signoutError && <p role="alert">{t('Could not sign out.','Déconnexion impossible.')}</p>}</aside>
    <main className="ms-content" key={section}>
      {section==='profile' && <Personal user={account.user} fr={fr}><div className="ms-pair">
        <article className="ms-stat"><header><span><AccountIcon name="wallet"/>{t('API balance','Solde API')}</span><Link href={href('subscription')}>{t('Learn more','Détails')}</Link></header><footer><div><strong>{balance}</strong><p>{t('Available balance','Solde disponible')}</p></div><button className="ms-primary" onClick={()=>setFund(true)}>{t('Top-up','Recharger')}</button></footer></article>
        <article className="ms-stat"><header><span><AccountIcon name="usage"/>{t('Usage history','Historique d’utilisation')}</span><Link href={href('usage')}>{t('See all','Tout voir')}</Link></header>{chart}<small>{period.start}<span>{today}</span></small></article></div></Personal>}
      {section==='sessions' && <Sessions session={account.session} fr={fr}/>}
      {section==='subscription' && <Subscription user={account.user} fr={fr} topUp={()=>setFund(true)}/>}
      {section==='usage' && <Usage fr={fr}/>}
      {report.error && <p role="alert">{t('Could not load billing data.','Données de facturation indisponibles.')} <button onClick={report.refresh}>{t('Retry','Réessayer')}</button></p>}
    </main>{fund && <BalanceTopUp fr={fr} signedIn close={()=>setFund(false)}/>}</div>
}
