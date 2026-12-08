'use client'

import { useId, useRef, useState } from 'react'
import { tokenMetrics, type TokenModel } from '../../lib/price-comparison'
import { benchmarkRelease } from '../../lib/language-models'

const currency = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:6})
const format = (value:number|null) => value === null ? '—' : currency.format(value)

export function TokenPricing({models}:{models:TokenModel[]}) {
  const [selected,setSelected] = useState<TokenModel|null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  function show(model:TokenModel) {
    setSelected(model)
    dialog.current?.showModal()
  }
  return <section className="pc-tokens">
    <header className="pc-token-heading"><h2>Models</h2><span>USD per 1M tokens</span></header>
    <div className="pc-table"><table aria-label="Models price comparison">
      <colgroup><col className="pc-token-name-col"/></colgroup>
      <colgroup span={4} className="pc-token-rate-cols"/>
      <colgroup span={6}/>
      <thead><tr>
        <th scope="col" rowSpan={2}>Model</th>
        <th className="pc-rate-group" colSpan={4} scope="colgroup">Market average</th>
        {['Esquisse price','Platforms','Difference','Supplier','Supplier cost','Gross margin'].map(label=><th key={label} scope="col" rowSpan={2}>{label}</th>)}
      </tr><tr>{tokenMetrics.map(metric=><th key={metric} scope="col">{metric}</th>)}</tr></thead>
      <tbody>{models.map(model=>{
        return <tr className="pc-row" key={model.id}>
          <th scope="row"><button type="button" className="pc-model" onClick={()=>show(model)} aria-haspopup="dialog">
            <span className="pc-model-mark"><img src={'/model-creators/'+model.icon} alt="" width="20" height="20"/></span>
            <span>{model.name}</span>
          </button></th>
          {tokenMetrics.map((metric,i)=>{
            const {mean,count} = model.market[i]
            return <td key={metric} title={metric+' · '+count+' comparable '+(count === 1 ? 'platform' : 'platforms')}>
              {format(mean)}
            </td>
          })}
          <td className="pc-price"><button type="button" className="pc-price-link" onClick={()=>show(model)} aria-haspopup="dialog">Unpublished</button></td>
          <td>{model.platforms.length ? <button className="pc-price-link pc-platform-button" type="button" aria-label={'Compare platform prices for '+model.name} aria-haspopup="dialog" onClick={()=>show(model)}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M2 13.5h12M4 10.5v-4m4 4v-8m4 8v-6"/></svg>{model.platforms.length}
          </button> : '—'}</td>
          <td>—</td>
          <td>Unpublished</td>
          <td>Unpublished</td>
          <td>Unpublished</td>
        </tr>
      })}</tbody>
    </table></div>
    <dialog ref={dialog} className="pc-dialog pc-token-dialog" aria-labelledby={title} onClose={()=>setSelected(null)} onClick={e=>{if(e.target===dialog.current) dialog.current.close()}}>
      {selected && <div className="pc-dialog-body">
        <header><div><h3 id={title}>{selected.name}</h3><small>USD per 1M tokens</small></div><button autoFocus type="button" aria-label="Close price details" onClick={()=>dialog.current?.close()}>×</button></header>
        <table aria-label="Token rate sources"><thead><tr><th>Rate</th><th><a href={selected.source} target="_blank" rel="noreferrer">Catalog ↗</a></th>{selected.platforms.map(platform=><th key={platform.name}><a href={platform.url} target="_blank" rel="noreferrer">{platform.name} ↗</a></th>)}</tr></thead>
          <tbody>{tokenMetrics.map((metric,i)=><tr key={metric}><th scope="row">{metric}</th><td>{format(selected.catalog[i])}</td>{selected.platforms.map(platform=><td key={platform.name}>{format(platform.rates[i])}</td>)}</tr>)}</tbody>
        </table>
        <p>Catalog reference · {benchmarkRelease.date}{selected.platforms.map(platform=><span key={platform.name}><br/>{platform.name} · {platform.checked}</span>)}</p>
        <p>Each market average gives equal weight to platforms reporting that rate. Weighted average input uses the effective input rate each platform reports for its own traffic.</p>
        <details className="pc-fold"><summary>Esquisse price details <b>Unpublished</b></summary>
          <dl>{['Supplier','Supplier cost','Gross margin','Difference from market'].map(label=><div key={label}><dt>{label}</dt><dd>Unpublished</dd></div>)}</dl>
        </details>
      </div>}
    </dialog>
  </section>
}
