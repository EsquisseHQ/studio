'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { money } from '../../lib/types'
import type { Category, Channel, Offer, PriceRow, TokenModel } from '../../lib/price-comparison'
import { TokenPricing } from './token-pricing'
import { pricingCategories } from '../pricing-menu'
import { ModelMark as ImageMark } from '../image/model-mark'
import { ModelMark as SpeechMark } from '../audio/speech-pickers'
import { SeriesMark } from '../video/video-model-picker'
import './comparison.css'

const usd = (cents:number|null, estimated=false) => cents === null ? 'Unpublished' : (estimated ? '≈ ' : '') + money(cents,'USD')
const percent = (value:number) => value.toLocaleString('en-US',{maximumFractionDigits:1})+'%'

type Disclosure = {'aria-expanded':boolean; 'aria-controls':string; onClick:()=>void}

function PricingMark({mark}:{mark:PriceRow['mark']}) {
  if ('image' in mark) return <ImageMark id={mark.image}/>
  if ('series' in mark) return <SeriesMark series={mark.series}/>
  if ('speech' in mark) return <SpeechMark model={mark.speech}/>
  return <img src={mark.src} width="20" height="20" alt=""/>
}

function OfferLine({offer,checked,unit}:{offer:Offer;checked:string;unit:'image'|'clip'}) {
  const [missing,setMissing] = useState(false)
  const host = new URL(offer.url).hostname.replace(/^(www|api|open|help|geo|i18n)\./,'')
  return <details className="pc-offer">
    <summary><span className="pc-logo" aria-hidden="true">{missing ? offer.name.slice(0,1) : <img alt="" width="24" height="24" src={'/competitors/'+host+'.png'} onError={()=>setMissing(true)}/>}</span>
      <span>{offer.name}{offer.plan && <small className="pc-offer-plan">{offer.plan}</small>}</span>
      <b>{offer.planCents != null ? usd(offer.planCents,true)+' / '+unit : offer.display ?? usd(offer.cents,offer.estimated)}</b>
    </summary>
    {offer.planOptions && <table className="pc-plan-rates" aria-label={offer.name+' individual annual plans'}>
      <thead><tr><th>Annual plan</th><th>USD / month</th><th>Est. / {unit}</th></tr></thead>
      <tbody>{offer.planOptions.map(plan=><tr key={plan.name}><th scope="row">{plan.name}</th><td>{usd(plan.monthlyUsd*100)}</td><td>{usd(plan.imageCents,true)}</td></tr>)}</tbody>
    </table>}
    <p>{offer.terms} <a href={offer.url} target="_blank" rel="noreferrer">Source ↗</a>{offer.planUrl && <> · <a href={offer.planUrl} target="_blank" rel="noreferrer">Plan ↗</a></>} · <time>{offer.checked ?? checked}</time></p>
  </details>
}

function OfferDialog({id,row,checked,price,margin,included,onDismiss}:{id:string;row:PriceRow;checked:string;price:string;margin:string;included:number;onDismiss:()=>void}) {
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
      <header><div><h3 id={id+'-title'}>{row.name}</h3><small>{row.unit}</small></div><button autoFocus type="button" aria-label="Close price details" onClick={onDismiss}>×</button></header>
      <h4>Platforms{prices.length > 0 && ' ('+prices.length+')'}</h4>
      {prices.length > 0 && <small>{included} of {prices.length} included in the average</small>}
      {prices.length ? prices.map(offer=><OfferLine key={offer.name} offer={offer} checked={checked} unit={row.category==='video'?'clip':'image'}/>) : <p>No platform prices available.</p>}
      <details className="pc-fold"><summary>Esquisse price details <b>{price}</b></summary>
        <dl><div><dt>Supplier</dt><dd>{supplier?.name ?? 'Unpublished'}</dd></div><div><dt>Supplier cost</dt><dd>{usd(supplier?.cents ?? null,supplier?.estimated)}</dd></div><div><dt>Gross margin</dt><dd>{margin}</dd></div></dl>
      </details>
    </div>
  </dialog>
}

function PriceLine({row, checked, open, onDetails, variants, nested}:{row:PriceRow; checked:string; open:boolean; onDetails:()=>void; variants?:Disclosure; nested?:boolean}) {
  const supplier = row.suppliers[0]
  const cost = supplier?.cents ?? null
  const price = cost !== null && row.fee !== null ? cost + row.fee : null
  const offers = row.offers
  const comparable = offers.filter(offer => offer.cents !== null)
  const mean = comparable.length ? comparable.reduce((sum,offer)=>sum+offer.cents!,0)/comparable.length : null
  const approximate = comparable.some(offer=>offer.estimated)
  const delta = price !== null && mean !== null && mean > 0 ? 100*(price-mean)/mean : null
  const margin = usd(row.fee, supplier?.estimated)+(price && row.fee !== null ? ' · '+percent(100*row.fee/price) : '')
  const id = 'price-detail-'+row.id.replace(/\s+/g,'-')
  const toggle = { 'aria-expanded':open, 'aria-controls':id, onClick:onDetails }
  const disclosure = variants ?? toggle
  const action = 'Compare prices across '+offers.length+' '+(offers.length===1?'platform':'platforms')
  const compareIcon = <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M2 13.5h12M4 10.5v-4m4 4v-8m4 8v-6"/></svg>
  return <tr className={nested ? 'pc-row pc-variant' : 'pc-row'}>
      <th scope="row"><button type="button" className="pc-model" {...disclosure} aria-label={nested ? row.name+' · '+row.unit : undefined}>
        <span aria-hidden="true" className={'pc-chevron'+(disclosure['aria-expanded']?' expanded':'')}>›</span>
        {!nested && <span className="pc-model-mark" aria-hidden="true"><PricingMark mark={row.mark}/></span>}
        <span>{nested ? (row.category === 'image' || row.category === 'video' ? row.unit : row.variant) : row.name}{!nested && <small>{row.unit}</small>}</span>
      </button></th>
      <td className="pc-price"><button type="button" className="pc-price-link" {...toggle} aria-haspopup="dialog" title="View price details" aria-label={'View price details for '+row.name+' · '+row.unit+' · '+usd(price,supplier?.estimated)}>
        {usd(price,supplier?.estimated)}
        {offers.length > 0 && <span className="pc-mobile-icon">{compareIcon}</span>}
      </button>
        {open && <OfferDialog id={id} row={row} checked={checked} price={usd(price,supplier?.estimated)} margin={margin} included={comparable.length} onDismiss={onDetails}/>}
      </td>
      <td className="pc-wide">{mean !== null ? <span title={'Based on '+comparable.length+' matching unit prices'}>{usd(mean,approximate)}{(row.category==='image' || row.category==='video') && comparable.length===1 && <small className="pc-single-price">1 price</small>}</span> : '—'}</td>
      <td className="pc-wide">{offers.length ? <button type="button" className="pc-price-link pc-platform-button" {...toggle} aria-haspopup="dialog" aria-label={action+' for '+row.name+' · '+row.unit} title={action}>{compareIcon}{offers.length}</button> : '—'}</td>
      <td className={delta !== null && delta < 0 ? 'pc-lower' : ''}>{delta === null ? '—' : (approximate || supplier?.estimated ? '≈ ' : '')+(delta === 0 ? 'Same price' : percent(Math.abs(delta))+(delta < 0 ? ' lower' : ' higher'))}</td>
      <td className="pc-wide">{supplier?.name ?? 'Unpublished'}</td>
      <td className="pc-wide">{usd(cost,supplier?.estimated)}</td>
      <td className="pc-wide">{margin}</td>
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

export function Comparison({rows,tokenModels,channel,category,checked}:{rows:PriceRow[];tokenModels:TokenModel[];channel:Channel;category:Category|'all';checked:string}) {
  const [query,setQuery] = useState('')
  const href = (cat:Category|'all',mode:Channel) => '/pricing?'+(cat==='all'?'view=all':'category='+cat)+(mode==='api'?'&channel=api':'')
  const filtered = rows.filter(row=>(category==='all' || row.category===category) && [row.name,row.unit,...row.suppliers.map(s=>s.name)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const tokens = tokenModels.filter(model=>[model.name,model.provider,...model.platforms.map(platform=>platform.name)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="pc">
    <div className="pc-controls"><label className="pc-find"><span aria-hidden="true">⌕</span><input type="search" aria-label="Search model prices" placeholder="Search models or suppliers" value={query} onChange={event=>setQuery(event.target.value)} /></label>
      <span className="pc-currency">USD · before tax</span><nav aria-label="Pricing channel" className="pc-switch">{(['studio','api'] as const).map(mode=><a key={mode} aria-current={mode===channel?'page':undefined} href={href(category,mode)}>{mode==='api'?'API':'Studio'}</a>)}</nav></div>
    <nav className="section-tabs" aria-label="Pricing category">{[{id:'all' as const,name:'All Model Prices'},...pricingCategories].map(cat=><a key={cat.id} aria-current={cat.id===category?'page':undefined} href={href(cat.id,channel)}>{cat.name}</a>)}</nav>
    {pricingCategories.map(cat=>{
      const entries=filtered.filter(row=>row.category===cat.id)
      return entries.length > 0 && <section key={cat.id}><h2>{cat.name}</h2><div className="pc-table"><table aria-label={cat.name+' price comparison'}>
        <thead><tr><th>Model / configuration</th><th>Esquisse price</th><th className="pc-wide">Market average</th><th className="pc-wide">Platforms</th><th>Difference</th><th className="pc-wide">Supplier</th><th className="pc-wide">Supplier cost</th><th className="pc-wide">Gross margin</th></tr></thead>
        {Object.entries(Object.groupBy(entries,row=>row.name)).map(([name,group])=>
          group && <ModelPrices key={name} entries={group} checked={checked}/>)}
      </table></div></section>
    })}
    {tokens.length > 0 && <TokenPricing models={tokens}/>}
    {!filtered.length && !tokens.length && <p role="status">{query ? 'No model matches your search.' : 'No models available in this category on the developer API.'}</p>}
    <details className="pc-method"><summary>How prices are compared</summary><p>Esquisse sells the products shown here. Our image and video panels cover Higgsfield, Kie AI, fal, WaveSpeed, Sume, Krea and OpenArt. The average includes each selected platform with a comparable price verified in the last 24 hours once per configuration. The market average uses matching unit prices for the selected channel. Video quotes cover a five-second 16:9 clip. Edits use a five-second source at the listed resolution. A draft covers the preview only. A single offer is a direct comparison. Subscription bundles and unverified conversions appear in the detail only. Approximate figures use ≈.</p><p>Difference is measured against the market average. Gross margin is the Esquisse fee divided by the pre-tax selling price, before operating costs. A free output has no margin percentage.</p><a href="https://github.com/EsquisseHQ/studio/issues/new?title=Price+correction">Report a pricing error</a></details>
  </div>
}
