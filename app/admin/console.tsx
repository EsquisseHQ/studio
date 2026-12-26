'use client'

import {useEffect,useRef,useState,useTransition} from 'react'
import {useRouter,useSearchParams} from 'next/navigation'
import Link from 'next/link'
import type {OperationsReport} from '../../lib/operations'
import {Icon} from '../more/api/api-icon'
import s from './admin.module.css'

const views={
  dashboard:"Vue d’ensemble",users:'Comptes',analytics:'Générations',
  wallet:'Finances',providers:'Fournisseurs',tasks:'Tâches'
} as const
type View=keyof typeof views
type Glyph=Parameters<typeof Icon>[0]['name']|'users'|'tasks'
function SymbolIcon({name}:{name:Glyph}) {
  if(name!=='users' && name!=='tasks')return <Icon name={name}/>
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={name==='users'?'M15 20v-1a6 5 0 0 0-12 0v1 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M17 4q6 3 0 6M18 14q4 1 4 6':'M20 12v8H4V4h12 M9 11l4 4 9-11'}/>
  </svg>
}
const date=(v:number|string)=>new Date(v).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const cash=(v:number|null)=>v===null?'En attente':(v/1e6).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:6})+' $'
const day=86400000
function Graph({data}:{data:OperationsReport}) {
  const [period,setPeriod]=useState(30)
  const [hover,setHover]=useState<number>()
  const start=(Math.floor(data.now/day)-period+1)*day
  const days=Array.from({length:period},(_,i)=>({date:start+i*day,real:0,demo:0}))
  for(const item of data.renders) {
    const point=days[Math.floor((Date.parse(item.created)-start)/day)]
    if(point)point[item.simulated?'demo':'real']+=item.images
  }
  const max=Math.max(4,Math.ceil(Math.max(...days.map(d=>d.demo+d.real))/4)*4)
  const total=days.reduce((a,b)=>a+b.demo+b.real,0)
  return <section className={s.panel}>
    <div className={s.top}><h2>Production d’images</h2>
      <div className={s.tabs}>{[7,30,90].map(n=><button key={n} aria-pressed={period===n} onClick={()=>{setPeriod(n);setHover(undefined)}}>{n} j</button>)}</div>
    </div>
    <div className={s.summary}><strong>{total}</strong> images sur {period} jours</div>
    <div className={s.plot}>
      {[4,3,2,1,0].map(n=><div key={n} className={s.line} style={{bottom:n*25+'%'}}><span>{max*n/4}</span></div>)}
      <div className={s.bars} onMouseLeave={()=>setHover(undefined)}>
        {days.map((d,i)=><div key={i} onMouseEnter={()=>setHover(i)} onClick={()=>setHover(i)} title={date(d.date)+' · '+(d.demo+d.real)}>
          <i style={{height:d.real/max*100+'%'}}/><i style={{height:d.demo/max*100+'%'}}/>
        </div>)}
      </div>
      {hover!==undefined && days[hover] && <output style={{left:Math.min(78,Math.max(22,(hover+.5)*100/period))+'%'}}>{date(days[hover].date)} · {days[hover].demo+days[hover].real}</output>}
    </div>
    <div className={s.axis}>{days.map((d,i)=>i%Math.ceil(period/5)===0||i===period-1?<span key={i}>{date(d.date).slice(0,-5)}</span>:null)}</div>
    <div className={s.legend}><span>Simulations</span><span>Réelles</span></div>
  </section>
}

function Table({head,rows,empty='Aucun résultat',download}:{head:string[];rows:(string|number)[][];empty?:string;download?:string}) {
  const [offset,setOffset]=useState(0)
  const page=offset>=rows.length?0:offset
  function exportRows(){
    const csv=[head,...rows].map(row=>row.map(cell=>{
      const value=String(cell)
      return '"'+(/^[\s]*[=+@-]/.test(value)?"'":'')+value.replaceAll('"','""')+'"'
    }).join(';')).join('\r\n')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}))
    a.download='esquisse-'+download+'.csv'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  if(!rows.length)return <p className={s.empty}>{empty}</p>
  return <>
    <div className={s.scroll}><table>
      <thead><tr>{head.map(label=><th key={label}>{label}</th>)}</tr></thead>
      <tbody>{rows.slice(page,page+12).map((row,i)=><tr key={i}>{row.map((v,k)=><td key={k}>{v==='Simulation'||v==='Réelle'?<span className={s.badge}>{v}</span>:v}</td>)}</tr>)}</tbody>
    </table></div>
    {download && <div className={s.foot}>
      <button onClick={exportRows}><Icon name="download"/> Export CSV</button>
      {rows.length>12 && <><button disabled={!page} onClick={()=>setOffset(page-12)}>←</button>
      {page+1}–{Math.min(rows.length,page+12)} / {rows.length}
      <button disabled={page+12>=rows.length} onClick={()=>setOffset(page+12)}>→</button></>}
    </div>}
  </>
}

type Props={report:OperationsReport;save:(data:FormData)=>Promise<boolean>;refreshBills:()=>Promise<void>}

export default function Console({report:r,save,refreshBills}:Props) {
  const section=useSearchParams().get('view') ?? ''
  const view=Object.hasOwn(views,section)?section as View:'dashboard'
  const [query,search]=useState('')
  const [kind,setKind]=useState<'task'|'expense'>('task')
  const [entryId,setEntryId]=useState('')
  const [error,setError]=useState('')
  const [busy,run]=useTransition()
  const modal=useRef<HTMLDialogElement>(null)
  const router=useRouter()
  useEffect(()=>{search('');setError('')},[view])
  const {library,totals,entries,margin}=r
  const tasks=entries.filter(e=>e.expense===null)
  const open=tasks.filter(e=>!e.closed)
  const expenses=entries.filter(e=>e.expense!==null)
  const spent=expenses.reduce((sum,e)=>sum+(e.closed?0:e.expense!),0)
  const real=r.renders.reduce((sum,item)=>sum+(item.simulated?0:item.images),0)
  const isHome=view==='dashboard'
  function create(type:'task'|'expense'){
    setKind(type)
    setEntryId(crypto.randomUUID())
    setError('')
    modal.current?.showModal()
  }
  function submit(form:FormData) {
    setError('')
    run(async()=>{
      try {
        if(!await save(form)){setError('Vérifie le libellé et le montant.');return}
        modal.current?.close()
        if(form.get('action')==='task' && view!=='tasks')router.push('/admin?view=tasks')
      } catch {setError('Échec de l’enregistrement. Réessaie.')}
    })
  }
  function journal(expense:boolean) {
    const items=expense?expenses:[...open,...tasks.filter(e=>e.closed)]
    return <section className={s.panel}>
      <div className={s.top}><h2>{expense?'Dépenses hors génération':'Liste des tâches'}</h2><span className={s.badge}>{expense?cash(spent):open.length+' à faire'}</span></div>
      {expense && <p>Enregistrement interne en USD. Aucun paiement ne sera déclenché.</p>}
      {!items.length && <p className={s.empty}>{expense?'Aucune dépense saisie.':'Ta première tâche apparaîtra ici.'}</p>}
      {items.map(e=><div key={e.id} className={s.entry}>
        <div><strong style={{textDecoration:e.closed?'line-through':'none'}}>{e.label}</strong><small>{date(e.created)} · {expense?(e.closed?'Annulée':cash(e.expense)):(e.closed?'Terminée':'À faire')}</small></div>
        <button disabled={busy} onClick={()=>{
          const form=new FormData()
          form.set('action','state');form.set('id',e.id);form.set('closed',e.closed?'0':'1')
          submit(form)
        }}>{expense?(e.closed?'Rétablir':'Annuler'):(e.closed?'Rouvrir':'Terminer')}</button>
      </div>)}
    </section>
  }
  const cards=(data:[Glyph,string,string|number,string,View][])=>{
    return <div className={s.cards}>{data.map(([icon,title,value,detail,target])=>
      <Link key={title} href={'/admin?view='+target}><div><SymbolIcon name={icon}/>{title}</div><b>{value}</b><small>{detail}</small></Link>)}</div>
  }
  const filter=(rows:(string|number)[][])=>rows.filter(row=>row.join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const lots=r.renders.map(v=>[v.id,v.model,v.account,v.images,v.simulated?'Simulation':'Réelle',date(v.created)])
  const searchBox=<label className={s.search}><Icon name="search"/><input type="search" value={query} onChange={e=>search(e.target.value)} aria-label="Rechercher" placeholder="Rechercher…"/></label>
  const billing=<section className={s.panel}>
    <div className={s.top}><h2>Muse Image 2.0</h2><span className={s.badge}>ToAPIs · USD</span></div>
    <p>{totals.delivered} / {totals.requested} images enregistrées · Devis cumulés de {cash(totals.estimate)} · Remboursements confirmés {totals.refunded}</p>
    {totals.checkable>0 && <form action={refreshBills}><button>Vérifier les coûts auprès de ToAPIs ({totals.checkable})</button></form>}
    {totals.pending>totals.checkable && <p>Certains envois sont sans identifiant. Vérifie leur facturation dans ToAPIs avant toute nouvelle tentative.</p>}
    <Table head={['Date UTC','Compte','Format','Livrées','Devis','Coût confirmé','Débit','Marge']} download="muse" empty="Aucun envoi à ToAPIs. Les simulations sont exclues."
      rows={r.recent.map(v=>[date(v.started),v.account??'Invité',v.resolution,v.delivered+' / '+v.requested,cash(v.estimate),cash(v.cost)+(v.pending?' + '+v.pending+' en attente':''),cash(v.debit),cash(v.pending?null:v.debit-v.cost)])}/>
  </section>

  return <div className={s.shell} lang="fr">
    <aside>
      <Link className={s.brand} href="/admin"><img src="/esquisse-logo.png" alt="" width={32} height={32}/>Esquisse <small>ERP</small></Link>
      <nav aria-label="Administration">{(Object.keys(views) as View[]).map(key=>
        <Link key={key} href={key==='dashboard'?'/admin':'/admin?view='+key} aria-current={key===view?'page':undefined}><SymbolIcon name={key}/>{views[key]}{key==='tasks'&&open.length>0&&<em>{open.length}</em>}</Link>)}</nav>
      <div className={s.sideBottom}><a href="/image">← Retour au Studio</a>
        <div><i/> Serveur local</div>
      </div>
    </aside>
    <main>
      <header><span>Administration <b>/</b> {views[view]}</span>
        <button title="Actualiser" aria-label="Actualiser" disabled={busy} onClick={()=>run(()=>router.refresh())}><Icon name="repeat"/></button>
        <span className={s.avatar}>LO</span>
      </header>
      <div className={s.body}>
        <div className={s.heading}><div><h1>{views[view]}</h1>
          <p>{({dashboard:'Activité du Studio au '+date(r.now),users:'Comptes du Studio · Identifiants masqués',analytics:'Historique des lots enregistrés · UTC',wallet:'Pilotage en dollars américains · Depuis le début',providers:'Suivi des appels Muse Image 2.0',tasks:'Suivi interne des opérations'})[view]}</p>
        </div>
        {view==='wallet'?<button className={s.primary} onClick={()=>create('expense')}><Icon name="plus"/> Dépense</button>:
        <button className={s.primary} onClick={()=>create('task')}><Icon name="plus"/> Nouvelle tâche</button>}</div>
        {error && !modal.current?.open && <p role="alert">{error}</p>}
        {isHome && <>
          {cards([['users','Comptes',r.users.length,library.creators+' avec des images','users'],
            ['analytics','Images',library.images,real+' réelles · '+(library.images-real)+' simulées','analytics'],
            ['providers','Coût fournisseur',cash(totals.cost),totals.pending+' en attente · ToAPIs','providers'],
            ['wallet','Marge sur Muse',cash(margin),'Hors frais et taxes','wallet']])}
          <div className={s.split}>
            <Graph data={r}/>
            <section className={s.panel}>
              <div className={s.top}><h2>Stockage</h2><Icon name="explore"/></div>
              <div className={s.ring} style={{background:library.images?'conic-gradient(#63d8ba '+(100*library.owned/library.images)+'%, #b291ff 0)':'#29282f'}}>
                <div><b>{(library.bytes/1048576).toLocaleString('fr-FR',{maximumFractionDigits:1})}</b><small>Mio utilisés</small></div>
              </div>
              <div className={s.key}>Mode invité<b>{library.images-library.owned}</b></div>
              <div className={s.key}>Sur compte<b>{library.owned}</b></div>
            </section>
          </div>
        </>}
        {(isHome||view==='analytics') && <section className={s.panel}>
          <div className={s.top}><h2>{isHome?'Dernières générations':'Lots enregistrés'}</h2>
            {isHome?<Link href="/admin?view=analytics">Tout voir →</Link>:searchBox}</div>
          <Table key={view+query} head={['Lot','Modèle','Compte','Images','Type','Date UTC']}
            rows={isHome?lots.slice(0,5):filter(lots)} download={isHome?undefined:'generations'}/>
        </section>}
        {view==='users' && <section className={s.panel}>
          <div className={s.top}><h2>{r.users.length} comptes</h2>{searchBox}</div>
          <p>Génération à J+7 · {r.eligible?r.returning+' / '+r.eligible+' comptes éligibles':'Aucune cohorte complète'} · Simulations incluses</p>
          <Table key={query} head={['Compte','Inscription','Images','Modèles utilisés','Dernière génération']} download="comptes"
            rows={filter(r.users.map(u=>[u.account,date(u.created),u.images,u.models.join(', ')||'—',u.last?date(u.last):'Aucune']))}/>
        </section>}
        {view==='tasks' && journal(false)}
        {view==='wallet' && <>
          {cards([['card','Débits clients',cash(totals.debit),'Utilisation de Muse','wallet'],['providers','Coût confirmé',cash(totals.cost),'Muse · ToAPIs','providers'],
            ['analytics','Marge sur Muse',cash(margin),'Débits moins coûts','wallet'],['wallet','Après dépenses',cash(margin===null?null:margin-spent),'Hors taxes et frais non saisis','wallet']])}
          <p>Recharges réelles après remboursements · {cash(r.netDeposits)} avant frais de paiement. La marge porte sur les crédits consommés. Les crédits fournisseur offerts comptent à leur valeur d’utilisation.</p>
          {journal(true)}
        </>}
        {view==='providers' && cards([['providers','Fournisseur','ToAPIs','Pilote local','providers'],['analytics','Demandées',totals.requested,'Images Muse','providers'],
          ['dashboard','Enregistrées',totals.delivered,'Images Muse','analytics'],['wallet','Coût confirmé',cash(totals.cost),totals.pending+' en attente','wallet']])}
        {(view==='wallet'||view==='providers')&&billing}
      </div>
    </main>
    <dialog ref={modal} aria-labelledby="editorTitle" onClose={()=>setError('')}>
      <form key={entryId} onSubmit={event=>{event.preventDefault();submit(new FormData(event.currentTarget))}}>
        <div className={s.top}><h2 id="editorTitle">{kind==='expense'?'Enregistrer une dépense':'Nouvelle tâche'}</h2><button aria-label="Fermer" type="button" onClick={()=>modal.current?.close()}><Icon name="close"/></button></div>
        <input type="hidden" name="id" value={entryId}/><input type="hidden" name="action" value={kind}/>
        <label>{kind==='expense'?'Libellé':'Tâche'}<input name="label" required maxLength={120} autoFocus placeholder={kind==='expense'?'Hébergement':'Ex. Vérifier les coûts Muse'}/></label>
        {kind==='expense' && <><label>Montant en USD<input name="amount" required inputMode="decimal" placeholder="0,00"/></label><p>Saisie interne uniquement. Aucun paiement ne sera envoyé.</p></>}
        {error && <p role="alert">{error}</p>}
        <button className={s.primary} disabled={busy}>{busy?'Enregistrement…':'Enregistrer'}</button>
      </form>
    </dialog>
  </div>
}
