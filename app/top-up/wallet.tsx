'use client'
import { useCopy } from '../i18n'

import { useDisplay } from '../display-currency'
import { useState } from 'react'
import { authClient } from '../../lib/auth-client'
import { AccountIcon } from '../account-icon'
import { imageCount, imageRates, topUpAmounts, maximum, minimum, PurchaseDialog, useTopUpCurrency } from '../checkout'
import { ModelMark } from '../image/model-mark'
import { useLanguage } from '../language'
import { CreditPreview } from '../more/api/credit-preview'
import { StudioFunds } from './studio-funds'
import '../more/api/analytics.css'

function Estimates({amount}:{amount:number}){
  const locale=useLanguage()
  return <div className="tu-estimates">{imageRates.map(({model,cents,id})=>
    <div key={model}><ModelMark id={id}/>
      <span>{model}</span><b>{imageCount(amount,cents).toLocaleString(locale)}</b>
    </div>)}</div>
}

export function Wallet(){
  const {data,isPending}=authClient.useSession()
  if(isPending)return <main className="tu-page" aria-busy="true"/>
  return <StudioFunds key={data?.user.id??'guest'} signedIn={!!data}><LegacyWallet/></StudioFunds>
}

function LegacyWallet(){
  const fr=useLanguage()==='fr'
  const t=useCopy()
  const {data}=authClient.useSession()
  const [draft,setDraft]=useState('5')
  const [purchase,setPurchase]=useState<number|null>(null)
  const [auto,setAuto]=useState(false)
  const fx=useDisplay()
  const {display}=useTopUpCurrency(fr,fx.code)
  const text=draft.trim().replace(',','.')
  const amount=Number(text)
  const valid=/^\d+(?:\.\d{1,2})?$/.test(text)&&amount>=minimum&&amount<=maximum
  const label=t('Top up','Recharger')
  return <main className="tu-page upgrade-page" >
    <header className="tu-hero">
      <small><AccountIcon name="wallet"/>{t('Pay as you go','Paiement à l’usage')}</small>
      <h1>{t('Top up your balance','Recharger ton solde')}</h1>
      <p>{t('Pay for what you create. No subscription, no expiry date on purchased funds.','Paie à chaque création, sans abonnement. Ton solde n’expire jamais.')}</p>
    </header>
    <div className="tu-heading"><h2>{t('Choose an amount','Choisis un montant')}</h2>
      <a href="/pricing">{t('Model prices','Tarifs des modèles')} ↗</a></div>
    <p className="tu-note">{t("Free demo")} · {t('USD before tax · Estimated 1K images per model, fees included.','USD hors taxes · Estimation par modèle en images 1K, frais inclus.')}</p>
    <div className="tu-grid">{topUpAmounts.map(n=>
      <article key={n}>
        <h3>${n}</h3>
        {fx.converted&&<div className="tu-equivalent">{fx.amount(n)}</div>}
        <Estimates amount={n}/>
        <button type="button" className="tu-buy" aria-label={label+' $'+n} onClick={()=>setPurchase(n)}>{label}</button>
      </article>)}</div>
    <form className="tu-custom" onSubmit={e=>{e.preventDefault();if(valid)setPurchase(amount)}}>
      <label>{t('Custom amount','Montant personnalisé')}
        <span><b>$</b><input inputMode="decimal" aria-label={t('Custom amount','Montant personnalisé')} aria-invalid={!valid}
          value={draft} maxLength={14} onChange={e=>setDraft(e.target.value)}/></span>
      </label>
      {valid?<div>{fx.converted&&<div className="tu-equivalent">{fx.amount(amount)}</div>}<Estimates amount={amount}/></div>:<p role="alert">{t('Enter $5 to $10,000, with up to two decimals.','Entre 5 et 10 000 $, avec deux décimales au maximum.')}</p>}
      <button className="tu-buy" type="submit" disabled={!valid}>{label}</button>
    </form>
    <div className="tu-info">
      <button type="button" onClick={()=>setAuto(true)}><AccountIcon name="update"/>{t('Auto top-up','Recharge automatique')}<span>{t('Off','Désactivée')} ›</span></button>
      <a href="/pricing?view=breakdown"><AccountIcon name="info"/>{t('How pricing works','Détail des tarifs')}<span>↗</span></a>
    </div>
    <p className="tu-note">{t('Bring your own key and pay your provider directly. Esquisse charges a 12.5% service fee.','Avec ta propre clé, tu paies directement ton fournisseur. Esquisse facture 12,5 % de frais de service.')}</p>
    <p className="tu-note">{t("Free demo")} · {t('Pilot preview · No payment is taken and your balance stays unchanged.','Simulation · Aucun prélèvement, ton solde reste inchangé.')}</p>
    {purchase!==null&&<PurchaseDialog dollars={purchase} display={display} currency={fx.code} signedIn={!!data} fr={fr} close={()=>setPurchase(null)}/>}
    {auto&&<CreditPreview mode="auto" balance={null} close={()=>setAuto(false)}/>}
  </main>
}
