'use client'
import { Label, useCopy } from '../i18n'

import { DisplayUnit, Money, useDisplay } from '../display-currency'
import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { money } from '../../lib/types'
import type { Category, Channel, Offer, PriceRow, Supplier, TokenModel } from '../../lib/price-comparison'
import { TokenPricing } from './token-pricing'
import { catalogReference, ProviderComparison, ProviderMark, ProviderPicker } from './provider-comparison'
import { pricingCategories } from '../pricing-menu'
import { PricingMark } from './pricing-mark'
import { CategoryIcon, MarginHeaders } from './price-metrics'
import { priceMargins } from '../../lib/price-comparison'
import { VideoIcon } from '../video/video-media'
import './comparison.css'
import { ConnectProvider } from './pricing-connections'

const rawPrice=(cents:number,estimated=false)=>(estimated?'≈ ':'')+money(cents,'USD')
const displayPrice=(cents:number|null,estimated=false)=>cents===null?<Label text="Unpublished"/>:<Money cents={cents} original={rawPrice(cents,estimated)}/>
const percent = (value:number) => value.toLocaleString('en-US',{maximumFractionDigits:1})+'%'

type Disclosure = {'aria-expanded':boolean; 'aria-controls':string; onClick:()=>void}

function SupplierLink({supplier}:{supplier:Supplier}) {
  const url = supplier.source ?? supplier.href
  const label = <><ProviderMark name={supplier.name}/>{supplier.name}</>
  if (!url) return <span className="pc-supplier">{label}</span>
  return <a className="pc-supplier" href={url} target="_blank" rel="noopener noreferrer"
    title={'Open '+supplier.name+' in a new tab'}>{label}</a>
}

function OfferLine({offer,checked,unit}:{offer:Offer;checked:string;unit:'image'|'clip'}) {
  const ui=useCopy()
  const [missing,setMissing] = useState(false)
  const host = new URL(offer.url).hostname.replace(/^(www|api|open|help|geo|i18n)\./,'')
  return <details className="pc-offer">
    <summary><span className="pc-logo" aria-hidden="true">{missing ? offer.name.slice(0,1) : <img alt="" width="24" height="24" src={'/competitors/'+host+'.png'} onError={()=>setMissing(true)}/>}</span>
      <span>{offer.name}<ConnectProvider name={offer.name}/>{offer.plan && <small className="pc-offer-plan">{offer.plan}</small>}</span>
      <b>{offer.planCents != null ? <>{displayPrice(offer.planCents,true)} / {unit}</> : offer.display ?? displayPrice(offer.cents,offer.estimated)}</b>
    </summary>
    {offer.planOptions && <table className="pc-plan-rates" aria-label={offer.name+' individual annual plans'}>
      <thead><tr><th>{ui("Annual plan")}</th><th><DisplayUnit/> / month</th><th>{ui("Est. /")} {unit}</th></tr></thead>
      <tbody>{offer.planOptions.map(plan=><tr key={plan.name}><th scope="row">{plan.name}</th><td>{displayPrice(plan.monthlyUsd*100)}</td><td>{displayPrice(plan.imageCents,true)}</td></tr>)}</tbody>
    </table>}
    <p>{offer.terms} <a href={offer.url} target="_blank" rel="noreferrer">{ui("Source ↗")}</a>{offer.planUrl && <> · <a href={offer.planUrl} target="_blank" rel="noreferrer">{ui("Plan ↗")}</a></>} · <time>{offer.checked ?? checked}</time></p>
  </details>
}

function OfferDialog({id,row,checked,price,margins,included,onDismiss}:{id:string;row:PriceRow;checked:string;price:React.ReactNode;margins:Record<string,string>;included:number;onDismiss:()=>void}) {
  const ui=useCopy()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog = ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  const prices = [...row.offers].sort((a,b)=>{
    const left = a.planCents ?? a.cents
    const right = b.planCents ?? b.cents
    if (left === null) return right === null ? 0 : 1
    if (right === null) return -1
    return right - left || a.name.localeCompare(b.name)
  })
  const supplier = row.suppliers[0]
  return <dialog ref={ref} id={id} className="pc-dialog" aria-labelledby={id+'-title'} onCancel={e=>{e.preventDefault();onDismiss()}} onClick={e=>{if(e.target===ref.current) onDismiss()}}>
    <div className="pc-dialog-body">
      <header><div><h3 id={id+'-title'}>{row.name}</h3><small>{row.unit}{row.category==='image' && ('image' in row.mark && row.mark.image!=='muse-image-2.0') && ' · '+ui("Free demo")}</small></div><button autoFocus type="button" aria-label={ui("Close price details")} onClick={onDismiss}>×</button></header>
      <h4>{ui("Platforms")}{prices.length > 0 && ' ('+prices.length+')'}</h4>
      {prices.length > 0 && <small>{included} {ui("of")} {prices.length} {ui("included in the average")}</small>}
      {prices.length ? prices.map(offer=><OfferLine key={offer.name} offer={offer} checked={checked} unit={row.category==='video'?'clip':'image'}/>) : <p>{ui("No platform prices available.")}</p>}
      <details className="pc-fold"><summary>Esquisse price details <b>{price}</b></summary>
        <dl><div><dt>{ui("Supplier")}</dt><dd>{supplier ? <SupplierLink supplier={supplier}/> : ui("Unpublished")}</dd></div><div><dt>{ui("Supplier cost")}</dt><dd>{displayPrice(supplier?.cents ?? null,supplier?.estimated)}</dd></div>
          <div><dt>Esquisse fee</dt><dd>{displayPrice(row.fee)}</dd></div>
          {Object.entries(margins).map(([label,value])=><div key={label}><dt>{ui(label)}</dt><dd>{value}</dd></div>)}
        </dl>
        {row.otherCostsCents == null && <p>{ui("Net margin is unavailable because other expenses per unit are unpublished.")}</p>}
      </details>
    </div>
  </dialog>
}

function PriceLine({row, checked, open, onDetails, variants, nested}:{row:PriceRow; checked:string; open:boolean; onDetails:()=>void; variants?:Disclosure; nested?:boolean}) {
  const ui=useCopy()
  const supplier = row.suppliers[0]
  const cost = supplier?.cents ?? null
  const fx=useDisplay()
  const {price,gross,markup,net} = priceMargins(cost,row.fee,row.otherCostsCents)
  const offers = row.offers
  const comparable = offers.filter(offer => offer.cents !== null)
  const mean = comparable.length ? comparable.reduce((sum,offer)=>sum+offer.cents!,0)/comparable.length : null
  const approximate = comparable.some(offer=>offer.estimated)
  const delta = price !== null && mean !== null && mean > 0 ? 100*(price-mean)/mean : null
  const rate = (value:number|null) => value === null ? '—' : (supplier?.estimated?'≈ ':'') + percent(value)
  const margins = {'Gross margin':rate(gross), 'Markup':rate(markup), 'Net margin':rate(net)}
  const id = 'price-detail-'+row.id.replace(/\s+/g,'-')
  const toggle = { 'aria-expanded':open, 'aria-controls':id, onClick:onDetails }
  const disclosure = variants ?? toggle
  const action = 'Compare prices across '+offers.length+' '+(offers.length===1?'platform':'platforms')
  const compareIcon = <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M2 13.5h12M4 10.5v-4m4 4v-8m4 8v-6"/></svg>
  return <tr className={nested ? 'pc-row pc-variant' : 'pc-row'}>
      <th scope="row"><button type="button" className="pc-model" {...disclosure} aria-label={nested ? row.name+' · '+row.unit : undefined}>
        {!nested && <span className="pc-model-mark" aria-hidden="true"><PricingMark mark={row.mark}/></span>}
        <span>{nested ? (row.category === 'image' || row.category === 'video' ? row.unit : row.variant) : row.name}{!nested && <small>{row.unit}{row.category==='image' && ('image' in row.mark && row.mark.image!=='muse-image-2.0') && ' · '+ui("Free demo")}</small>}</span>
      </button></th>
      <td className="pc-price" data-published={price!==null}><button type="button" className="pc-price-link" {...toggle} aria-haspopup="dialog" title={ui("View price details")} aria-label={'View price details for '+row.name+' · '+row.unit+' · '+(price===null?'Unpublished':fx.text(price/100,rawPrice(price,supplier?.estimated)))}>
        {displayPrice(price,supplier?.estimated)}
        {offers.length > 0 && <span className="pc-mobile-icon">{compareIcon}</span>}
      </button>
        {open && <OfferDialog id={id} row={row} checked={checked} price={displayPrice(price,supplier?.estimated)} margins={margins} included={comparable.length} onDismiss={onDetails}/>}
      </td>
      <td className="pc-wide">{mean !== null ? <span title={'Based on '+comparable.length+' matching unit prices'}>{displayPrice(mean,approximate)}{(row.category==='image' || row.category==='video') && comparable.length===1 && <small className="pc-single-price">{ui("1 price")}</small>}</span> : '—'}</td>
      <td className="pc-wide">{offers.length ? <button type="button" className="pc-price-link pc-platform-button" {...toggle} aria-haspopup="dialog" aria-label={action+' for '+row.name+' · '+row.unit} title={action}>{compareIcon}{offers.length}</button> : '—'}</td>
      <td className={delta !== null && delta < 0 ? 'pc-lower' : ''}>{delta === null ? '—' : (approximate || supplier?.estimated ? '≈ ' : '')+(delta === 0 ? ui('Same price') : ui(delta < 0 ? '{n} lower' : '{n} higher').replace('{n}',percent(Math.abs(delta))))}</td>
      <td className="pc-wide">{supplier ? <><SupplierLink supplier={supplier}/><ConnectProvider name={supplier.name}/></> : '—'}</td>
      <td className="pc-wide">{cost===null ? '—' : displayPrice(cost,supplier?.estimated)}</td>
      {Object.entries(margins).map(([label,value])=><td className="pc-wide" data-metric={label} key={label}>
        {value}{label==='Gross margin' && gross!==null && <small className="pc-fee">{displayPrice(row.fee)}</small>}
      </td>)}
    </tr>
}

function ModelPrices({entries,checked}:{entries:PriceRow[];checked:string}) {
  const [expanded,setExpanded] = useState(false)
  const [detail,setDetail] = useState('')
  const variantsId = useId()
  const primary = entries.find(row=>row.variant==='1K') ?? entries[0]
  const variants = entries.filter(row=>row!==primary)
  const disclosure = variants.length ? {
    'aria-controls':variantsId, 'aria-expanded':expanded,
    onClick:()=>{setExpanded(!expanded);setDetail('')}
  } : undefined
  const showLine = (row:PriceRow,nested:boolean) => <PriceLine key={row.id} row={row} checked={checked} nested={nested}
    variants={nested ? undefined : disclosure} open={detail===row.id} onDetails={()=>setDetail(detail===row.id?'':row.id)}/>
  return <>
    <tbody>{showLine(primary,false)}</tbody>
    {disclosure && <tbody id={variantsId} hidden={!expanded}>{expanded && variants.map(row=>showLine(row,true))}</tbody>}
  </>
}


export function Comparison({rows,tokenModels,channel,checked,apiDashboard}:{rows:PriceRow[];tokenModels:TokenModel[];channel:Channel;checked:string;apiDashboard:boolean}) {
  const ui=useCopy()
  const params = useSearchParams()
  const category = params.get('view')==='all' || !params.has('category') ? 'all' :
    pricingCategories.find(cat=>cat.id===params.get('category'))?.id ?? (apiDashboard ? 'all' : 'image')
  const comparing = params.get('compare')==='1'
  const providers = [...new Set([...rows.flatMap(row=>row.offers.map(offer=>offer.name)),
    ...tokenModels.flatMap(model=>[catalogReference,...model.platforms.map(platform=>platform.name)])])].sort((a,b)=>a.localeCompare(b))
  const selected = params.has('provider') ? [...new Set(params.getAll('provider'))].filter(name=>providers.includes(name)) :
    [category==='models'?'OpenRouter':'fal'].filter(name=>providers.includes(name))
  function setComparison(enabled:boolean,names:string[]) {
    const url=new URL(window.location.href)
    url.searchParams.delete('provider')
    if(enabled) {
      url.searchParams.set('compare','1')
      for(const name of names.length ? names : ['']) url.searchParams.append('provider',name)
    } else url.searchParams.delete('compare')
    if(enabled===comparing) window.history.replaceState(null,'',url)
    else window.history.pushState(null,'',url)
  }
  const [query,setQuery] = useState('')
  const href = (cat:Category|'all',mode:Channel) => (apiDashboard
    ? '/more/api?view=pricing' + (cat==='all' ? '' : '&category='+cat)
    : '/pricing?'+(cat==='all'?'view=all':'category='+cat)+(mode==='api'?'&channel=api':'')) +
    (comparing ? '&compare=1'+(selected.length ? selected : ['']).map(name=>'&provider='+encodeURIComponent(name)).join('') : '')
  const filtered = rows.filter(row=>(category==='all' || row.category===category) && [row.name,row.unit,...row.suppliers.map(s=>s.name),
    ...(comparing ? row.offers.map(offer=>offer.name) : [])].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const tokens = category==='all' || category==='models' ? tokenModels.filter(model=>[model.name,model.provider,...model.platforms.map(platform=>platform.name)].join(' ').toLowerCase().includes(query.trim().toLowerCase())) : []
  const count = new Set(filtered.map(row=>row.category+'/'+row.name)).size + tokens.length
  return <div className="pc">
    <div className="pc-toolbar">
      {!apiDashboard && <div>
        <div className="pc-title"><h1>{ui("Pricing")}</h1><span role="status">{count} {count===1?'model':ui("models")}</span></div>
        <p><DisplayUnit/> {ui("before tax")} <span>{ui("Pay as you go")}</span> <Link href="/top-up">{ui("Top up")} ↗</Link></p>
      </div>}
      <label className="pc-find"><VideoIcon name="search"/>
        <input type="search" aria-label={ui("Search model prices")} placeholder={ui("Search models or suppliers")} value={query} onChange={event=>setQuery(event.target.value)} />
      </label>
    </div>
    <div className="pc-controls">
      <nav className="pc-switch pc-categories" aria-label={ui("Pricing category")}>
        {(['all','video','image','audio','models'] as const).map(id=>
          <a key={id} aria-current={id===category?'page':undefined} href={href(id,channel)} onClick={event=>{
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button!==0) return
            event.preventDefault()
            if (id!==category) window.history.pushState(null,'',event.currentTarget.href)
          }}>
            <CategoryIcon category={id}/>{id==='all' ? ui("All models") : ui(pricingCategories.find(cat=>cat.id===id)?.name??'')}
          </a>)}
      </nav>
      <div className="pc-actions">
        {!apiDashboard && <nav aria-label={ui("Pricing channel")} className="pc-switch">
          {(['studio','api'] as const).map(mode=>
            <Link key={mode} scroll={false} aria-current={mode===channel?'page':undefined} href={href(category,mode)}>{mode==='api'?'API':ui("Studio")}</Link>)}
        </nav>}
        {comparing && <ProviderPicker providers={providers} selected={selected} onChange={names=>setComparison(true,names)}/>}
        <button className="pc-compare" type="button" onClick={()=>setComparison(!comparing,selected)}><VideoIcon name={comparing?'arrow':'masonry'}/>{comparing?ui("Back to pricing"):ui("Compare prices with others")}</button>
      </div>
    </div>
    {comparing && <ProviderComparison key={category+'/'+query} rows={filtered} models={tokens} selected={selected}/>}
    {!comparing && pricingCategories.map(cat=>{
      const entries=filtered.filter(row=>row.category===cat.id)
      return entries.length > 0 && <section key={cat.id}><h2><CategoryIcon category={cat.id}/>{ui(cat.name)}</h2><div className="pc-table"><table aria-label={cat.name+' price comparison'}>
        <thead><tr><th>{ui("Model / configuration")}</th><th>{ui('Esquisse price')}</th><th className="pc-wide">{ui("Market average")}</th><th className="pc-wide">{ui("Platforms")}</th><th>{ui("Difference")}</th><th className="pc-wide">{ui("Supplier")}</th><th className="pc-wide">{ui("Supplier cost")}</th><MarginHeaders/></tr></thead>
        {Object.entries(Object.groupBy(entries,row=>row.name)).map(([name,group])=>
          group && <ModelPrices key={name} entries={group} checked={checked}/>)}
      </table></div></section>
    })}
    {!comparing && tokens.length > 0 && <TokenPricing models={tokens}/>}
    {!filtered.length && !tokens.length && <p role="status">{query ? ui("No model matches your search.") : ui("No models available in this category on the developer API.")}</p>}
    <details className="pc-method"><summary>{ui("How prices are compared")}</summary><p>{ui("Esquisse sells the products shown here. Our image and video panels cover Higgsfield, Kie AI, fal, WaveSpeed, Sume, Krea and OpenArt. The average includes each selected platform with a comparable price verified in the last 24 hours once per configuration. The market average uses matching unit prices for the selected channel. Video quotes cover a five-second 16:9 clip. Edits use a five-second source at the listed resolution. A draft covers the preview only. A single offer is a direct comparison. Subscription bundles and unverified conversions appear in the detail only. Approximate figures use ≈.")}</p><p>{ui("Difference is measured against the market average. Gross margin divides the Esquisse fee by the pre-tax price. Markup divides the same fee by the supplier cost. Net margin divides profit after all costs and taxes by the pre-tax price. A dash indicates missing data or a zero denominator.")}</p><a href="https://github.com/EsquisseHQ/esquisse/issues/new?title=Price+correction">{ui("Report a pricing error")}</a></details>
  </div>
}
