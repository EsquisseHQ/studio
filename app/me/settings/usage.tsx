import { creationModels, isStudioImage } from '../../../lib/studio-image-models'
import { useLanguage } from '../../language'
import { useCopy } from '../../i18n'
import { useDisplay } from '../../display-currency'
import { useEffect, useRef, useState } from 'react'
import type { UsageEntry } from '../../../lib/account-usage'
import { AccountIcon } from '../../account-icon'
import { Icon } from '../../more/api/api-icon'
import { CreditPreview } from '../../more/api/credit-preview'
import { ChoiceMenu } from './choice-menu'
import { Panel, Refresh, RefillPanel } from './panels'

type Report = {entries:UsageEntry[]; balance:number}
const colors = ['#31bf80','#ea54b9','#22bbdf','#a17bff','#edbf3e','#fb8766','#739cf9']
const day = 86400000
const iso = (ms:number)=>new Date(ms).toISOString().slice(0,10)
const periodStart=(today:string,days:number)=>iso(Date.parse(today)-(days-1)*day)
const modelName = (id:string) => creationModels.find(model=>model.id===id)?.name ?? id

function Filter({title,options,selected,change,searchLabel,empty}:{
  title:string;options:string[];selected:string[];change:(next:string[])=>void;searchLabel?:string;empty:string
}) {
  const root=useRef<HTMLDetailsElement>(null)
  const [query,setQuery]=useState('')
  useEffect(()=>{
    function dismiss(event:Event) {
      if(root.current?.open && !root.current.contains(event.target as Node)) root.current.open=false
    }
    document.addEventListener('pointerdown',dismiss)
    document.addEventListener('focusin',dismiss)
    return ()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('focusin',dismiss)}
  },[])
  const filtered=options.filter(value=>value.toLowerCase().includes(query.trim().toLowerCase()))
  return <details className="ms-filter" ref={root} onToggle={e=>{if(!e.currentTarget.open)setQuery('')}}
    onKeyDown={e=>{if(e.key==='Escape'&&root.current){root.current.open=false;root.current.querySelector('summary')?.focus()}}}>
    <summary>{title}{selected.length>0 && <span className="ms-count">{selected.length}</span>}<AccountIcon name="chevron"/></summary>
    <div className="ms-options">
      {searchLabel && <input type="search" aria-label={searchLabel} placeholder={searchLabel} value={query} onChange={e=>setQuery(e.target.value)}/>}
      <label><input type="checkbox" checked={!selected.length} onChange={()=>change([])}/>{title}</label>
      {filtered.map(value=><label key={value}><input type="checkbox" checked={selected.includes(value)}
        onChange={e=>change(e.target.checked?[...selected,value]:selected.filter(v=>v!==value))}/>{value}</label>)}
      {!filtered.length && <small>{empty}</small>}
    </div>
  </details>
}

export function Usage({fr}:{fr:boolean}) {
  const t=useCopy()
  const locale=useLanguage()
  const fx=useDisplay()
  const money=fx.cents
  const today=iso(Date.now())
  const [preset,setPreset]=useState('7')
  const [custom,setCustom]=useState({start:periodStart(today,7),end:today})
  const [revision,setRevision]=useState(0)
  const [data,setData]=useState<Report>()
  const [failed,setFailed]=useState(false)
  const [preview,setPreview]=useState(false)
  const [models,setModels]=useState<string[]>([])
  const [actions,setActions]=useState<string[]>([])
  const [page,setPage]=useState(0)
  const [size,setSize]=useState(25)
  const {start,end}=preset==='custom'?custom:{start:periodStart(today,Number(preset)),end:today}
  const valid=!!start && !!end && start<=end && end<=today

  useEffect(()=>{
    setData(undefined);setFailed(false);setPage(0)
    if(!valid)return
    const abort=new AbortController()
    fetch('/api/account/usage?'+new URLSearchParams({start,end,part:'history'}),{signal:abort.signal,cache:'no-store'})
      .then(async response=>{
        if(!response.ok)throw Error()
        const result:Report=await response.json()
        if(!abort.signal.aborted)setData(result)
      }).catch(()=>{if(!abort.signal.aborted)setFailed(true)})
    return ()=>abort.abort()
  },[start,end,revision,valid])

  function resetFilters() {setModels([]);setActions([]);setPage(0)}
  const actionLabels = {
    spent:t('Spent','Dépensé'), generated:t('Generated','Création'), granted:t('Granted','Crédité'),
    reserved:t('Reserved','Réservé'), failed:t('Failed','Échec')
  }
  const entries=data?.entries??[]
  const totals=new Map<string,number>()
  let spent=0,generations=0
  for(const entry of entries) {
    if(!entry.model||!entry.generations)continue
    const name=modelName(entry.model)
    totals.set(name,(totals.get(name)??0)+entry.cents)
    spent+=entry.cents
    generations+=entry.generations
  }
  const shares=Array.from(totals,([name,cents])=>({name,cents,percent:spent?cents*100/spent:0})).sort((a,b)=>b.cents-a.cents)
  const metrics=[
    ['wallet',money(spent),t('Total cost','Coût total')],
    ['currency',data?money(data.balance):'—',t('API balance','Solde API')],
    ['sparkle',totals.size,t('Features used','Modèles utilisés')],
    ['image',generations,t('Total generations','Créations')]
  ] as const
  const feature=(entry:UsageEntry)=>entry.model?modelName(entry.model):t('API credit','Crédit API')
  const options=Array.from(new Set(entries.map(feature))).sort()
  const filtered=entries.filter(row=>(!models.length||models.includes(feature(row)))&&(!actions.length||actions.includes(actionLabels[row.action])))
  const pages=Math.max(1,Math.ceil(filtered.length/size))
  const loading=!data&&!failed&&valid
  const noMatches=t('No matches','Aucun résultat')
  const dateFormat=new Intl.DateTimeFormat(locale,{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
  const shortDate=new Intl.DateTimeFormat(locale,{month:'short',day:'numeric',timeZone:'UTC'})
  const periods=[1,7,30,90,180,365].map(days=>{
    const from=periodStart(today,days)
    const format=from.slice(0,4)===today.slice(0,4)?shortDate:dateFormat
    return {value:String(days),label:days===1?t('Today','Aujourd’hui'):t('Last {n} days').replace('{n}',String(days)),
      detail:format.formatRange(new Date(from),new Date(today))}
  })
  const timeFormat=new Intl.DateTimeFormat(locale,{hour:'numeric',minute:'2-digit',timeZone:'UTC'})

  return <div className="ms-usage">
    <header className="ms-page-header">
      <div><h1>{t('Usage history','Historique d’utilisation')}</h1>
        <p>{t('View studio generations, API spend and credits','Consulte tes créations, tes dépenses et tes crédits API')}</p></div>
      <div className="ms-tools"><Refresh fr={fr} busy={loading||!valid} onClick={()=>setRevision(n=>n+1)}/>
        <ChoiceMenu label={t('Period','Période')} value={preset} icon={<Icon name="calendar"/>}
          options={[...periods,{value:'custom',label:t('Custom','Personnalisée'),icon:<Icon name="calendar"/>}]}
          change={value=>{setPreset(value);resetFilters()}}/>
      </div>
    </header>
    {preset==='custom' && <div className="ms-dates">
      {(['start','end'] as const).map(key=><label key={key}>{key==='start'?t('Start','Début'):t('End','Fin')}
        <input type="date" max={today} value={custom[key]} onChange={e=>{setCustom({...custom,[key]:e.target.value});resetFilters()}}/></label>)}
    </div>}
    {!valid && <p role="alert">{t('Choose a valid date range ending today or earlier.','Choisis une période valide se terminant au plus tard aujourd’hui.')}</p>}
    {failed && <p role="alert">{t('Could not load usage. Refresh to retry.','Historique indisponible. Actualise la page.')}</p>}
    <Panel title={t('Spend overview','Aperçu des dépenses')} icon="usage" action={<a href="/more/api?view=pricing">{t('Learn more','Voir les tarifs')}</a>}>
      <div className="ms-metrics">{metrics.map(([icon,value,title])=><div key={icon} className="ms-surface">
        <span className="ms-tile"><AccountIcon name={icon}/></span><div><strong>{data?value:'—'}</strong><small>{title}</small></div>
      </div>)}</div>
      <div className="ms-surface ms-breakdown">
        <div className="ms-stack" aria-hidden="true">{shares.map(({name,percent},i)=><span key={name} style={{width:percent+'%',background:colors[i%colors.length]}}/>)}</div>
        <div className="ms-legend">{shares.map(({name,cents,percent},i)=><span key={name} title={fx.centsText(cents)+(fx.converted?" · "+fx.title(cents/100):"")}>
          <i style={{background:colors[i%colors.length]}}/>{name} <small>{Math.round(percent)}%</small></span>)}
          {!spent && <small>{data?t('No spend in this period.','Aucune dépense sur cette période.'):loading?'…':'—'}</small>}
        </div>
      </div>
    </Panel>
    <RefillPanel fr={fr} open={()=>setPreview(true)}/>
    <Panel title={t('Usage history','Historique d’utilisation')} icon="usage" count={data?filtered.length:undefined}>
      <div className="ms-surface ms-history">
        <table className="ms-grid">
          <thead><tr>
            <th>{t('Amount','Montant')}</th>
            <th><Filter title={t('All features','Tous les modèles')} options={options} selected={models} empty={noMatches}
              searchLabel={t('Search features…','Rechercher un modèle…')} change={values=>{setModels(values);setPage(0)}}/></th>
            <th><Filter title={t('All actions','Toutes les actions')} options={Object.values(actionLabels)} selected={actions} empty={noMatches}
              change={values=>{setActions(values);setPage(0)}}/></th>
            <th>{t("Date (UTC)")}</th>
          </tr></thead>
          <tbody>{filtered.slice(page*size,(page+1)*size).map((row,i)=><tr key={page*size+i}>
            <td><strong>{row.action==='granted'?'+':''}{money(row.cents)}</strong></td>
            <td>{feature(row)}{row.generations>1 && ' × '+row.generations}</td>
            <td>{actionLabels[row.action]}</td>
            <td><time dateTime={new Date(row.date).toISOString()}>{dateFormat.format(row.date)} <small>{timeFormat.format(row.date)}</small></time></td>
          </tr>)}</tbody>
        </table>
        {!filtered.length && <p role="status" className="ms-empty">{data?entries.length?noMatches:t('No requests in this period.','Aucune requête sur cette période.'):loading?t('Loading…','Chargement…'):'—'}</p>}
      </div>
      {filtered.length>0 && <footer className="ms-paging">
        <label>{t('Show','Afficher')} <select value={size} onChange={e=>{setSize(+e.target.value);setPage(0)}}>
          {[10,25,50,100].map(n=><option key={n}>{n}</option>)}</select></label>
        <span>{t('Page '+(page+1)+' of '+pages,'Page '+(page+1)+' sur '+pages)}</span>
        <button disabled={!page} aria-label={t('Previous page','Page précédente')} onClick={()=>setPage(page-1)}>‹</button>
        <button disabled={page+1>=pages} aria-label={t('Next page','Page suivante')} onClick={()=>setPage(page+1)}>›</button>
      </footer>}
    </Panel>
    {preview && <CreditPreview mode="auto" balance={data?.balance??null} close={()=>setPreview(false)}/>}
  </div>
}
