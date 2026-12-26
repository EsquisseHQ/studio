import { studioImageModels } from '../../../lib/studio-image-models'
import { useLanguage } from '../../language'
import { useCopy } from '../../i18n'
import { useDisplay } from '../../display-currency'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { Receipt } from '../../../lib/types'
import { AccountIcon } from '../../account-icon'
import { asset } from '../../gallery'
import { libraryPreferences } from '../../assets/library-data'
import { BillingAddress, TestCardDialog, type BillingSummary } from '../../more/api/billing'
import { CreditPreview } from '../../more/api/credit-preview'
import { Panel, RefillPanel } from './panels'

type User = {id:string; name:string; email:string; createdAt:Date}

function useAccountData<T>(path:string) {
  const [data,setData]=useState<T>()
  const [failed,setFailed]=useState(false)
  const [revision,setRevision]=useState(0)
  useEffect(()=>{
    const abort=new AbortController()
    setData(undefined);setFailed(false)
    fetch(path,{signal:abort.signal,cache:'no-store'}).then(async response=>{
      if(!response.ok)throw Error()
      const result:T=await response.json()
      if(!abort.signal.aborted)setData(result)
    }).catch(()=>{if(!abort.signal.aborted)setFailed(true)})
    return ()=>abort.abort()
  },[path,revision])
  return {data,setData,failed,retry:()=>setRevision(n=>n+1)}
}

export function Subscription({user,fr,topUp}:{user:User;fr:boolean;topUp:()=>void}) {
  const t=useCopy()
  const locale=useLanguage()
  const fx=useDisplay()
  const money=fx.cents
  const [modal,setModal]=useState<'card'|'auto'|null>(null)
  const [edit,setEdit]=useState(false)
  const [manage,setManage]=useState(false)
  const [page,setPage]=useState(0)
  const billing=useAccountData<BillingSummary>('/api/account/billing')
  const gallery=useAccountData<Receipt[]>('/api/studio/gallery')
  const history=useAccountData<{entries:{date:number|null;amount:number}[];more:boolean}>('/api/account/billing?part=history&type=credit&page='+page)
  const summary=billing.data
  const total=summary ? summary.balance+summary.monthlySpend : 0
  const available=summary && total>0 ? Math.max(0,Math.min(100,100*summary.balance/total)) : 0
  const demos=gallery.data?.filter(item=>item.simulated).length
  const started=user.createdAt?new Date(user.createdAt).toLocaleDateString(locale,{day:'numeric',month:'short',year:'numeric'}):'—'
  const benefits=[
    t('Local image simulator','Simulateur d’images local'),t('Video and audio studies','Études vidéo et audio'),
    t('Model playground preview','Aperçu du Playground'),t('Private render library','Bibliothèque privée'),
    t('Price estimates before generation','Devis avant chaque création'),t('Downloadable receipts','Reçus téléchargeables')
  ]
  const tools=[
    ['image','/image',t('Create Image','Créer une image'),t('Generate images in the studio','Génère des images dans le studio')],
    ['appearance','/image/edit',t('Edit Image','Modifier une image'),t('Adjust your images','Retouche tes images')],
    ['video','/video',t('Create Video','Créer une vidéo'),t('Prepare video drafts','Prépare des brouillons vidéo')],
    ['audio','/audio',t('Audio Studio','Studio audio'),t('Explore sound and voice studies','Explore les sons et les voix')],
    ['sparkle','/models/playground','Playground',t('Compare language models','Compare les modèles de langage')],
    ['folder','/assets',t('My renders','Mes créations'),t('Organize and download your work','Classe et télécharge tes créations')]
  ] as const
  const retry=(fn:()=>void)=><button onClick={fn}>{t('Retry','Réessayer')}</button>
  return <div className="ms-subscription">
    <header className="ms-page-header">
      <div><h1>{t('Balance & billing','Solde et facturation')}</h1><p>{t('Review your balance, top-ups and payment methods','Consulte ton solde, tes recharges et tes moyens de paiement')}</p></div>
    </header>
    <Panel title={t('Balance & billing','Solde et facturation')} icon="diamond">
      <div className="ms-surface sub-plan">
        <div className="sub-row">
          <div><h2>{t('Pay as you go','Paiement à l’usage')}</h2><p>{t('No subscription. Purchased funds never expire.','Sans abonnement. Ton solde acheté n’expire pas.')}</p></div>
          <Link className="sub-outline" href="/top-up">{t('Top-up options','Options de recharge')}</Link>
        </div>
        <ul>{benefits.map(benefit=><li key={benefit}><AccountIcon name="check"/>{benefit}</li>)}</ul>
      </div>
    </Panel>
    <Panel title={t('Credits','Crédits')} icon="currency" action={<Link href="/me/settings?view=usage">{t('Learn more','Voir le détail')}</Link>}>
      <div className="ms-surface sub-credit">
        <div className="sub-row">
          <div className="sub-numbers">
            <div><small>{t('API balance','Solde API')}</small><strong>{summary?money(summary.balance):'—'}</strong></div>
            <div><small>{t('Spent this month','Dépensé ce mois')}</small><strong>{summary?money(summary.monthlySpend):'—'}</strong></div>
          </div>
          <button className="sub-outline" onClick={topUp}><span aria-hidden="true">＋</span>{t('Top up','Recharger')}</button>
        </div>
        <div className="sub-meter" role="meter" aria-valuenow={available} aria-valuemin={0} aria-valuemax={100}
          aria-label={t('Available balance as a share of balance plus monthly spend','Part du solde disponible dans le total du solde et des dépenses du mois')}>
          <div style={{width:available+'%'}}/>
        </div>
        {billing.failed && <p role="alert">{t('Billing unavailable.','Facturation indisponible.')} {retry(billing.retry)}</p>}
      </div>
    </Panel>
    <RefillPanel fr={fr} open={()=>setModal('auto')}/>
    <Panel title={t('Free simulator','Simulateur gratuit')} icon="grid">
      <div className="sub-overview">
        <div className="ms-surface"><div><strong>{studioImageModels.length} {t('models','modèles')}</strong><small>{t('Free to try','Démo gratuite')}</small></div><span className="ms-tile"><AccountIcon name="grid"/></span></div>
        <div className="ms-surface"><div><strong>{demos?.toLocaleString(locale)??'—'}</strong><small>{t('Demo generations','Créations démo')}</small></div><span className="ms-tile"><AccountIcon name="sparkle"/></span></div>
        <div className="ms-surface"><div><strong>{money(0)}</strong><small>{t('Cost per demo','Coût par démo')}</small></div><span className="ms-tile"><AccountIcon name="wallet"/></span></div>
      </div>
      <div className="ms-surface sub-table"><table className="ms-grid">
        <thead><tr><th>{t('Model name','Modèle')}</th><th>{t('Starts','Début')}</th><th>{t('Expires','Expiration')}</th><th>{t('Status','Statut')}</th></tr></thead>
        <tbody>{studioImageModels.map(({id,name})=><tr key={id}>
          <td><Link href={'/image?model='+id}><img src="/esquisse-logo.png" alt="" width="20" height="20"/><span>{name}<small>{t('Free demo','Démo gratuite')}</small></span></Link></td>
          <td data-label={t('Starts','Début')}>{started}</td><td data-label={t('Expires','Expiration')}>{t('No expiry','Sans échéance')}</td>
          <td><span className="sub-active">{t('Active','Actif')}</span></td>
        </tr>)}</tbody>
      </table></div>
      <div className="ms-surface sub-row sub-access"><div><strong>{t('Usage history','Historique d’utilisation')}</strong>
        <p>{t('See your generations and API spending','Retrouve tes créations et tes dépenses API')}</p></div>
        <Link className="sub-outline" href="/me/settings?view=usage"><AccountIcon name="usage"/>{t('See history','Voir l’historique')}</Link></div>
    </Panel>
    <Panel title={t('Pending invoices','Factures en attente')} icon="receipt" action={<Link href="/more/api?view=billing">{t('View billing','Facturation')}</Link>}>
      <div className="ms-surface sub-invoices">
        <table className="ms-grid">
          <thead><tr><th>{t("Description")}</th><th>{t('Due on','Échéance')}</th><th>{t('Status','Statut')}</th><th>{t("Total")}</th></tr></thead>
          <tbody><tr><td colSpan={4}>{t('No pending invoices. API usage is prepaid.','Aucune facture en attente. L’utilisation de l’API est prépayée.')}</td></tr></tbody>
        </table>
      </div>
      <div className="ms-surface sub-history">
        <strong>{t('Billing history','Historique de facturation')}</strong>
        {history.failed?retry(history.retry):!history.data?<p role="status">…</p>:!history.data.entries.length?
          <p>{t('No top-ups recorded.','Aucune recharge enregistrée.')}</p>:
          history.data.entries.map((entry,i)=><div className="sub-row" key={i}>
            <span>{entry.date===null?'—':new Date(entry.date).toLocaleDateString(locale,{timeZone:'UTC'})}</span>
            <strong>+{money(entry.amount)}</strong></div>)}
        {(page>0||history.data?.more)&&<footer className="ms-paging">
          <button disabled={!page} aria-label={t('Previous page','Page précédente')} onClick={()=>setPage(page-1)}>‹</button>
          {page+1}<button disabled={!history.data?.more} aria-label={t('Next page','Page suivante')} onClick={()=>setPage(page+1)}>›</button>
        </footer>}
      </div>
    </Panel>
    <Panel title={t('Payment methods','Moyens de paiement')} icon="card">
      <div className="ms-surface sub-methods">
        <div className="sub-row"><small>{t('Card info','Carte')}</small><small>{t('Expiry date','Expiration')}</small></div>
        {summary?.demoCard && <div className="sub-row"><strong><AccountIcon name="check"/>{t('Test card','Carte test')} •••• 4242</strong><span>—</span></div>}
        <button disabled={!summary} onClick={()=>setModal('card')}>{summary?.demoCard?t('Remove test card','Retirer la carte test'):t('＋ Add new payment method','＋ Ajouter un moyen de paiement')}</button>
      </div>
    </Panel>
    <section className="ms-surface sub-billing">
      <div className="sub-row">
        <div><h2>{t('Billing information','Informations de facturation')}</h2>
          <p>{t('Manage the billing details on your account','Gère les coordonnées de facturation de ton compte')}</p></div>
        <button className="sub-outline" disabled={!summary} aria-expanded={edit} onClick={()=>setEdit(!edit)}>{edit?t('Close','Fermer'):t('Manage','Gérer')}</button>
      </div>
      {edit && summary && <BillingAddress fr={fr} address={summary.address} name={user.name} email={user.email} enabled
        onSaved={address=>billing.setData({...summary,address})}/>}
    </section>
    {gallery.data?<Rewind items={gallery.data} fr={fr} owner={user.id}/>:
      <Panel title={t('Your Rewind','Ta rétrospective')} icon="sparkle">
        {gallery.failed?<p role="alert">{t('Could not load renders.','Créations indisponibles.')} {retry(gallery.retry)}</p>:<p className="ms-empty">…</p>}
      </Panel>}
    <Panel title={t('Studio tools','Outils du Studio')} icon="grid">
      <div className="ms-surface sub-tools">
        {tools.map(([icon,url,label,description])=><div key={url} className="sub-row">
          <span className="ms-tile"><AccountIcon name={icon}/></span>
          <div><h2>{label}</h2><p>{description}</p></div>
          <Link href={url} aria-label={t('Open ','Ouvrir ')+label}>{t('Open','Ouvrir')}</Link>
        </div>)}
        <h3>{t('Pricing','Tarifs')}</h3>
        <div className="sub-row"><span className="ms-tile"><AccountIcon name="info"/></span>
          <div><h2>{t('Using your own key','Ta clé personnelle')}</h2><p>{t('BYOK service fee','Frais de service BYOK')}</p></div>
          <button aria-expanded={manage} onClick={()=>setManage(!manage)}>{manage?t('Hide','Masquer'):t('Show','Afficher')}</button>
        </div>
        {manage && <div className="sub-row sub-settings"><p>{t('Your provider bills you directly. Esquisse charges a 12.5% service fee.','Ton fournisseur te facture directement. Esquisse prélève 12,5 % de frais de service.')}</p>
          <Link href="/pricing">{t('View prices','Voir les prix')}</Link></div>}
      </div>
    </Panel>
    <button className="sub-up" onClick={()=>window.scrollTo({top:0})}>↑ {t('Scroll up','Haut de page')}</button>
    {modal==='card' && summary && <TestCardDialog fr={fr} active={summary.demoCard} close={()=>setModal(null)} saved={demoCard=>billing.setData({...summary,demoCard})}/>}
    {modal==='auto' && <CreditPreview mode="auto" balance={summary?.balance??null} close={()=>setModal(null)}/>}
  </div>
}

function Rewind({items,owner,fr}:{items:Receipt[];owner:string;fr:boolean}) {
  const t=useCopy()
  const rail=useRef<HTMLDivElement>(null)
  const [edges,setEdges]=useState({first:true,last:false})
  function move(direction:number) {
    const node=rail.current
    if(!node?.firstElementChild)return
    node.scrollBy({left:direction*(node.firstElementChild.clientWidth+12),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }
  useEffect(()=>{
    const node=rail.current!
    function sync(){
      setEdges({first:node.scrollLeft<2,last:node.scrollLeft+node.clientWidth>=node.scrollWidth-2})
    }
    const observer=new ResizeObserver(sync)
    observer.observe(node)
    node.addEventListener('scroll',sync)
    return ()=>{observer.disconnect();node.removeEventListener('scroll',sync)}
  },[])
  const [images,setImages]=useState<string[]>([])
  useEffect(()=>{
    try {
      const {states}=libraryPreferences(owner)
      setImages(items.filter(item=>!states[item.id]?.trash).slice(0,4).map(item=>asset('image',item.id)))
    } catch {setImages([])}
  },[items,owner])
  const counts=new Map<string,number>()
  for(const item of items)counts.set(item.model,(counts.get(item.model)??0)+1)
  const ranking=Array.from(counts).sort((a,b)=>b[1]-a[1]).slice(0,3)
  const examples=['/studies/chrome.webp','/studies/wave.webp','/studies/iris.webp','/studies/portrait.webp']
  return <Panel title={t('Your Rewind','Ta rétrospective')} icon="sparkle" action={<div className="sub-arrows">
    <button disabled={edges.first} onClick={()=>move(-1)} aria-label={t('Previous card','Carte précédente')}>‹</button>
    <button disabled={edges.last} onClick={()=>move(1)} aria-label={t('Next card','Carte suivante')}>›</button>
  </div>}>
    <div className="sub-rewind" tabIndex={0} ref={rail}>
    <Link href={images.length?'/assets':'/image'}>
      <strong><b>{items.length} {t(items.length===1?'image':'images',items.length===1?'image':'images')}</b><br/>
        {images.length?t('View your renders','Voir tes créations'):t('Create your first image','Créer une image')}</strong>
      <div className="sub-fan">{(images.length?images:examples).map(src=><img key={src} src={src} loading="lazy" alt=""/>)}</div>
      <small>Esquisse · {images.length?t('My renders','Mes créations'):t('Examples','Exemples')}</small>
    </Link>
    <Link href="/video">
      <strong><b>{t('Video Studio','Studio vidéo')}</b><br/>{t('Explore motion studies','Explorer les études de mouvement')}</strong>
      <div className="sub-stills">{['concrete','wave','coupe'].map(name=><img src={'/studies/'+name+'.webp'} loading="lazy" key={name} alt=""/>)}</div>
      <small>Esquisse · {t('Examples','Exemples')}</small>
    </Link>
    <Link href={ranking.length?'/me/settings?view=usage':'/models'}>
      <strong><b>{ranking.length?t('Top image models','Modèles favoris'):t('Model catalog','Catalogue des modèles')}</b><br/>
        {ranking.length?t('By images generated','Par nombre d’images'):t('Explore the models','Explorer les modèles')}</strong>
      {ranking.length?<div className="sub-ranking">{ranking.map(([model,count])=><div key={model}>
        <span>{model}</span><b style={{height:Math.max(22,140*count/ranking[0][1])}}>{count}</b>
      </div>)}</div>:<img className="sub-cover" src="/studies/iris.webp" alt="" loading="lazy"/>}
      <small>Esquisse · {t('Models','Modèles')}</small>
    </Link>
    </div>
  </Panel>
}
