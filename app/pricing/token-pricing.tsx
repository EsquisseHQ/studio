'use client'
import { useCopy } from '../i18n'

import { DisplayUnit, Money } from '../display-currency'
import { useId, useRef, useState } from 'react'
import { tokenMetrics, type TokenModel } from '../../lib/price-comparison'
import { benchmarkRelease } from '../../lib/language-models'
import { CategoryIcon, MarginHeaders } from './price-metrics'
import { ProviderMark } from '../models/provider-mark'
import { ProviderMark as PlatformMark } from './provider-comparison'
import { ConnectProvider } from './pricing-connections'

const currency = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:6})
const format = (value:number|null) => value === null ? '—' : <Money cents={value*100} original={currency.format(value)}/>

function TokenRateTable({model}:{model:TokenModel}) {
  const ui=useCopy()
  return <table aria-label={ui("Token rate sources")}><thead><tr><th>{ui("Rate")}</th><th><a href={model.source} target="_blank" rel="noreferrer">{ui("Catalog ↗")}</a></th>
    {model.platforms.map(platform=><th key={platform.name}><a className="pc-supplier" href={platform.url} target="_blank" rel="noreferrer"><PlatformMark name={platform.name}/>{platform.name}</a><ConnectProvider name={platform.name}/></th>)}</tr></thead>
    <tbody>{tokenMetrics.map((metric,i)=><tr key={metric}><th scope="row">{metric}</th><td>{format(model.catalog[i])}</td>
      {model.platforms.map(platform=><td key={platform.name}>{format(platform.rates[i])}</td>)}</tr>)}</tbody>
  </table>
}

export function TokenPricing({models}:{models:TokenModel[]}) {
  const ui=useCopy()
  const [selected,setSelected] = useState<TokenModel|null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  function show(model:TokenModel) {
    setSelected(model)
    dialog.current?.showModal()
  }
  return <section className="pc-tokens">
    <header className="pc-token-heading"><h2><CategoryIcon category="models"/>{ui("Models")}</h2><span><DisplayUnit/> {ui("per 1M tokens")}</span></header>
    <div className="pc-table"><table aria-label={ui("Models price comparison")}>
      <colgroup><col className="pc-token-name-col"/></colgroup>
      <colgroup span={4} className="pc-token-rate-cols"/>
      <colgroup span={8}/>
      <thead><tr>
        <th scope="col" rowSpan={2}>{ui("Model")}</th>
        <th className="pc-rate-group" colSpan={4} scope="colgroup">{ui("Market average")}</th>
        {['Esquisse price','Platforms','Difference','Supplier','Supplier cost'].map(label=><th key={label} scope="col" rowSpan={2}>{label}</th>)}
        <MarginHeaders tokens/>
      </tr><tr>{tokenMetrics.map(metric=><th key={metric} scope="col">{metric}</th>)}</tr></thead>
      <tbody>{models.map(model=>{
        return <tr className="pc-row" key={model.id}>
          <th scope="row"><button type="button" className="pc-model" onClick={()=>show(model)} aria-haspopup="dialog">
            <span className="pc-model-mark"><ProviderMark icon={model.icon}/></span>
            <span>{model.name}</span>
          </button></th>
          {tokenMetrics.map((metric,i)=>{
            const {mean,count} = model.market[i]
            return <td key={metric} title={metric+' · '+count+' comparable '+(count === 1 ? 'platform' : 'platforms')}>
              {format(mean)}
            </td>
          })}
          <td className="pc-price"><button type="button" className="pc-price-link" onClick={()=>show(model)} aria-haspopup="dialog">{ui("Unpublished")}</button></td>
          <td>{model.platforms.length ? <button className="pc-price-link pc-platform-button" type="button" title={model.platforms.map(p=>p.name).join(', ')} aria-label={'Compare platform prices for '+model.name} aria-haspopup="dialog" onClick={()=>show(model)}>
            <PlatformMark name={model.platforms[0].name}/>{model.platforms.length}
          </button> : '—'}</td>
          <td>—</td>
          {['Supplier','Supplier cost','Gross margin','Markup','Net margin'].map(label=><td key={label} title={label+' unpublished'}>—</td>)}
        </tr>
      })}</tbody>
    </table></div>
    <dialog ref={dialog} className="pc-dialog pc-token-dialog" aria-labelledby={title} onClose={()=>setSelected(null)} onClick={e=>{if(e.target===dialog.current) dialog.current.close()}}>
      {selected && <div className="pc-dialog-body">
        <header><div><h3 id={title}>{selected.name}</h3><small><DisplayUnit/> {ui("per 1M tokens")}</small></div><button autoFocus type="button" aria-label={ui("Close price details")} onClick={()=>dialog.current?.close()}>×</button></header>
        <TokenRateTable model={selected}/>
        <p>{ui("Catalog reference ·")} {benchmarkRelease.date}{selected.platforms.map(platform=><span key={platform.name}><br/>{platform.name} · {platform.checked}</span>)}</p>
        <p>{ui("Each market average gives equal weight to platforms reporting that rate. Weighted average input uses the effective input rate each platform reports for its own traffic.")}</p>
        <details className="pc-fold"><summary>Esquisse price details <b>{ui("Unpublished")}</b></summary>
          <dl>{['Supplier','Supplier cost','Gross margin','Markup','Net margin','Difference from market'].map(label=><div key={label}><dt>{ui(label)}</dt><dd>{ui("Unpublished")}</dd></div>)}</dl>
        </details>
      </div>}
    </dialog>
  </section>
}
