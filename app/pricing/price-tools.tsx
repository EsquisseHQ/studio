'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useState, type MouseEvent } from 'react'
import type { Channel } from '../../lib/price-comparison'
import { benchmarkRelease } from '../../lib/language-models'
import { priceTools, PriceToolIcon, pricingCategories } from '../pricing-menu'
import { ProviderMark } from '../models/provider-mark'
import { ConnectProvider } from './pricing-connections'
import { PricingMark } from './pricing-mark'
import { CategoryIcon } from './price-metrics'
import { ranking, type Rate, type Source } from './tool-rates'
import './comparison.css'
import './price-tools.css'

const currency = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:6})
const usd = (n:number|null)=>n===null ? '—' : currency.format(n)
const sources = {esquisse:'Esquisse price', market:'Market average', catalog:'Model Catalog'}
const titles = {image:'Image',video:'Video',audio:'Audio',models:'Models'}
type Changes = Record<string,string|null>

function Mark({row}:{row:Rate}) {
  return <span className="pc-model-mark" aria-hidden="true">
    {'icon' in row.mark ? <ProviderMark icon={row.mark.icon}/> : <PricingMark mark={row.mark}/>}
  </span>
}

function Supplier({row}:{row:Rate}) {
  return <>{row.url ? <a href={row.url} target="_blank" rel="noreferrer">{row.supplier}</a> : row.supplier}<ConnectProvider name={row.supplier}/></>
}

export function PriceTools({rates,channel}:{rates:Rate[];channel:Channel}) {
  const params = useSearchParams()
  const view = params.get('view')==='cheapest' ? 'cheapest' : 'compare'
  const category = pricingCategories.find(c=>c.id===params.get('category'))?.id ?? 'image'
  const tokens = category==='models'
  const entries = rates.filter(r=>r.category===category)
  const units = [...new Set(entries.map(r=>r.unit))]
  const defaultUnit = category==='video' ? '5 s · 720p · 16:9' : units[0]
  const unit = units.find(u=>u===params.get('unit')) ?? (units.includes(defaultUnit) ? defaultUnit : units[0])
  const rows = entries.filter(r=>r.unit===unit)
  const choices:Source[] = tokens ? ['catalog','market'] : ['esquisse','market']
  const source = choices.find(s=>s===params.get('source')) ??
    (rows.some(r=>r[choices[0]]!==null) || !rows.some(r=>r.market!==null) ? choices[0] : 'market')
  const ranked = ranking(rows,source)
  const options = [...rows.filter(r=>r[source]!==null),...rows.filter(r=>r[source]===null)]
  const left = rows.find(r=>r.id===params.get('a')) ?? options[0]
  const right = rows.find(r=>r.id===params.get('b') && r!==left) ?? options.find(r=>r!==left)
  const [query,setQuery] = useState('')
  const [volume,setVolume] = useState('100')
  const count = Number(volume)
  const valid = Number.isSafeInteger(count) && count>0 && count<=1000000
  function href(changes:Changes) {
    const next = new URLSearchParams(params.toString())
    for(const [key,value] of Object.entries(changes)) {
      if(value===null) next.delete(key)
      else next.set(key,value)
    }
    return '/pricing?'+next.toString()
  }
  function change(changes:Changes) {
    setQuery('')
    window.history.replaceState(null,'',href(changes))
  }
  // Both tools use the same price snapshot. Only a channel change needs fresh server data.
  function navigate(event:MouseEvent<HTMLAnchorElement>) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button!==0) return
    event.preventDefault()
    setQuery('')
    if (window.location.href!==event.currentTarget.href) window.history.pushState(null,'',event.currentTarget.href)
  }
  const visible = ranked.filter(({row})=>(row.name+' '+row.supplier).toLowerCase().includes(query.trim().toLowerCase()))
  const max = ranked.at(-1)?.price ?? 0
  const alternate = tokens ? 'catalog' : 'esquisse'
  const missing = category==='video' && !rows.some(r=>r.esquisse!==null)
  const pair = left && right ? [left,right] : []
  const high = Math.max(...pair.map(r=>r[source] ?? 0))
  const low = Math.min(...pair.map(r=>r[source] ?? Infinity))
  const comparable = pair.length===2 && pair.every(r=>r[source]!==null)
  const best = pair.find(r=>r[source]===low)
  const all = '/pricing?view=all'+(channel==='api'?'&channel=api':'')
  return <div className="pt-layout">
    <nav className="pt-nav" aria-label="Pricing tools">
      <Link href={all}><CategoryIcon category="all"/>All Model Prices</Link>
      {priceTools.map(t=><a key={t.id} href={href({view:t.id})} aria-current={view===t.id?'page':undefined} onClick={navigate}>
        <PriceToolIcon view={t.id}/>{t.name}
      </a>)}
    </nav>
    <div className="pc pt-main">
      <div className="pc-toolbar">
        <div><div className="pc-title"><h1>{view==='compare'?'Compare Models':'Cheapest Models'}</h1></div>
          <p>USD before tax <span>{tokens?'Per million tokens':'Per configuration'}</span></p>
        </div>
        {!tokens && <nav aria-label="Pricing channel" className="pc-switch">
          {(['studio','api'] as const).map(mode=><Link key={mode} scroll={false} aria-current={mode===channel?'page':undefined}
            href={href({channel:mode})} onClick={()=>setQuery('')}>{mode==='studio'?'Studio':'API'}</Link>)}
        </nav>}
      </div>
      <div className="pc-controls">
        <nav className="pc-switch pc-categories" aria-label="Pricing category">
          {pricingCategories.map(c=><a key={c.id} aria-current={category===c.id?'page':undefined}
            href={href({category:c.id,unit:null,source:null,a:null,b:null})} onClick={navigate}>
            <CategoryIcon category={c.id}/>{c.name}
          </a>)}
        </nav>
      </div>
      <div className="pt-controls">
        <label>Configuration<select value={unit} onChange={e=>change({unit:e.target.value,a:null,b:null})}>
          {units.map(u=><option key={u}>{u}</option>)}
        </select></label>
        <label>Price source<select value={source} onChange={e=>change({source:e.target.value})}>
          {choices.map(s=><option key={s} value={s}>{sources[s]}</option>)}
        </select></label>
        {view==='compare' ? <label>Quantity<input type="number" min="1" max="1000000" step="1" value={volume} aria-invalid={!valid}
          onChange={e=>setVolume(e.target.value)}/></label>
          : <label>Search<input type="search" placeholder="Model or supplier" value={query} onChange={e=>setQuery(e.target.value)}/></label>}
      </div>
      {view==='compare' && !valid && <p role="alert">Enter a whole number from 1 to 1,000,000.</p>}
      {view==='compare' && pair.length===2 ? <>
        <div className="pt-pair">
          {pair.map((row,i)=>{
            const price = row[source]
            const total = price!==null && valid ? count*price : null
            return <div className="pt-card" key={i}>
              <label className="pt-model"><Mark row={row}/>
                <select aria-label={'Model '+(i+1)} value={row.id} onChange={e=>change(i===0 ? {a:e.target.value,b:right!.id} : {a:left.id,b:e.target.value})}>
                  {options.map(r=><option value={r.id} key={r.id} disabled={pair[1-i]===r}>{r.name}{r[source]===null?' · No rate':''}</option>)}
                </select>
              </label>
              <div className="pt-total">{price===null?'No rate':usd(total)}</div>
              <div className="pt-unit">{price===null?'No published price for this configuration':usd(price)+' × '+(valid?count.toLocaleString('en-US'):'—')}</div>
              <div className="pt-bar"><i style={{width:(high && price!==null ? price/high*100 : 0)+'%'}}/></div>
            </div>
          })}
        </div>
        <div className="pt-difference" role="status">{!comparable ? (ranked.length<2 ? 'Fewer than two rates are available for this configuration.' : 'Select two models with published rates to compare costs.') :
          high===low ? 'Both models cost the same.' : <><b>{best?.name}</b> costs {((high-low)/high*100).toLocaleString('en-US',{maximumFractionDigits:2})}% less{valid && <> · Save <b>{usd((high-low)*count)}</b></>}</>}</div>
        <table className="pt-table pt-details" aria-label="Model cost comparison">
          <thead><tr><th>Per unit</th>{pair.map(r=><th key={r.id}>{r.name}</th>)}</tr></thead>
          <tbody>
            <tr><th scope="row">{sources[alternate]}</th>{pair.map(r=><td key={r.id}>{usd(r[alternate])}</td>)}</tr>
            <tr><th scope="row">Market average</th>{pair.map(r=><td key={r.id}>{usd(r.market)}</td>)}</tr>
            <tr><th scope="row">Market prices</th>{pair.map(r=><td key={r.id}>{r.platforms}</td>)}</tr>
            <tr><th scope="row">{tokens?'Provider':'Supplier'}</th>{pair.map(r=><td key={r.id}><Supplier row={r}/></td>)}</tr>
          </tbody>
        </table>
      </> : view==='compare' ? <div className="pt-empty">{left && <p>{left.name} · {usd(left[source])}</p>}Choose a configuration with at least two models.</div>
        : ranked.length ? <>
          <table className="pt-table pt-ranking" aria-label="Cheapest models">
            <thead><tr><th>#</th><th>Model</th><th>Unit price</th><th>Compare</th></tr></thead>
            <tbody>{visible.map(({row,price,rank})=>{
              const other = ranked[0].row===row ? ranked[1]?.row : ranked[0].row
              return <tr key={row.id} data-lowest={rank===1}>
                <td>{rank}</td>
                <th scope="row"><div className="pt-model"><Mark row={row}/><div>
                  <a href={row.href}>{row.name}</a><small><Supplier row={row}/></small>
                </div></div></th>
                <td><div className="pt-cost"><div className="pt-bar"><i style={{width:(max ? price/max*100 : 0)+'%'}}/></div>{usd(price)}</div></td>
                <td>{other && <Link className="pt-vs" aria-label={'Compare '+row.name+' with '+other.name}
                  href={href({view:'compare',a:row.id,b:other.id})} onClick={()=>setQuery('')}>Compare</Link>}</td>
              </tr>
            })}</tbody>
          </table>
          {!visible.length && <div className="pt-empty">No matches. <button onClick={()=>setQuery('')}>Clear search</button></div>}
          <p className="pt-note">{ranked.length} of {rows.length} models have a published rate. Rankings exclude missing prices.</p>
        </> : <div className="pt-empty">
          <p>No published rates for this configuration.</p>
          <Link href={'/pricing?category='+category+(channel==='api'?'&channel=api':'')}>View all {titles[category]} prices</Link>
        </div>}
      {missing && <p className="pt-note">Live generation rates for this category are pending.</p>}
      <p className="pt-note">{source==='market' ? tokens ? 'OpenRouter rates · 6 Dec 2026' :
        'Average of available pay-per-use quotes. Subscription estimates are excluded.' :
        tokens ? 'Model Catalog snapshot · '+benchmarkRelease.date : 'Esquisse uses the listed supplier for each model.'} A dash means no rate is available.</p>
      {category==='audio' && <p className="pt-note">Free local option · <a href="/audio">Sound Studies</a></p>}
    </div>
  </div>
}
