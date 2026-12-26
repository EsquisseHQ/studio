'use client'
import { useCopy } from '../i18n'

import { useState } from 'react'
import { mediaNames, models, type CatalogEntry, type Medium } from '../../lib/catalog'

function Card({item}: {item: CatalogEntry}) {
  const ui=useCopy()
  return <article className="model-card"><a className="model-art" href={item.href} aria-label={'Open '+item.name}><img alt="" src={item.art}/></a>
    <div className="model-copy"><small>{mediaNames[item.medium]} / {item.provider}</small><h2><a href={item.href}>{item.name}</a></h2>
      <p>{ui(item.description)}</p><div className="model-foot"><span>{ui(item.mode)}</span><strong>{ui(item.price)}</strong></div></div></article>
}
function Comparison() {
  const ui=useCopy()
  const [left, setLeft] = useState<string>(models[0].id)
  const [right, setRight] = useState<string>(models[1].id)
  const items = [left,right].map(id => models.find(item => item.id === id)!)
  const fields = ['Usage','Provider','Access','Output','Provider cost'] as const
  const values = (item: CatalogEntry) => [mediaNames[item.medium], item.provider, item.mode, item.output, item.price+' / '+item.unit]
  return <div className="table-box"><table><caption className="sr-only">{ui("Model comparison")}</caption><thead><tr><th>{ui("Compare")}</th>
    {items.map((m,i) => <th key={i}><select aria-label={'Model '+(i+1)} value={m.id} onChange={e => (i === 0 ? setLeft : setRight)(e.target.value)}>
      {models.map(item => <option key={item.id} value={item.id} disabled={item.id === items[1-i].id}>{item.name}</option>)}</select></th>)}</tr></thead>
    <tbody>{fields.map((f,i) => <tr key={f}><th scope="row">{f}</th>{items.map(item => <td key={item.id}>{values(item)[i]}</td>)}</tr>)}
    <tr><th scope="row">{ui("Studio")}</th>{items.map(item => <td key={item.id}><a className="quiet-link" href={item.href}>{ui("Open")}</a></td>)}</tr></tbody></table></div>
}
export function Catalog({view, initialMedia}: {view:string; initialMedia:string}) {
  const ui=useCopy()
  const [media, setMedia] = useState(initialMedia)
  const [query, setQuery] = useState('')
  const visible = models.filter(item => (!media || !(media in mediaNames) || item.medium === media) &&
    (item.name+' '+item.provider+' '+mediaNames[item.medium]).toLocaleLowerCase('en').includes(query.trim().toLocaleLowerCase('en')))
  const current = ['providers','compare'].includes(view) ? view : ''
  return <><nav className="section-tabs" aria-label={ui("Browse the model catalog")}>
    {[['','All models'],['providers','Providers'],['compare','Compare']].map(([id,label]) => <a key={id} aria-current={current === id ? 'page' : undefined} href={id ? '/models?view='+id : '/models?media=all'}>{label}</a>)}</nav>
    {current === 'compare' ? <Comparison/> : current === 'providers' ?
      <div className="provider-list">{Array.from(new Set(models.map(m=>m.provider))).map(p => <section key={p}><h2>{p}</h2>
        {models.filter(m=>m.provider===p).map(m=><a key={m.id} href={m.href}>{m.name}<small>{m.mode}</small></a>)}</section>)}</div> :
      <><div className="catalog-tools"><div className="filters" role="group" aria-label={ui("Media type")}>
        <button aria-pressed={!media || !(media in mediaNames)} onClick={()=>setMedia('')}>{ui("All")}</button>
        {(Object.keys(mediaNames) as Medium[]).map(key=><button key={key} aria-pressed={media===key} onClick={()=>setMedia(key)}>{mediaNames[key]}</button>)}</div>
        <input type="search" value={query} aria-label={ui("Search models or providers")} placeholder={ui("Search models or providers…")} onChange={e=>setQuery(e.target.value)}/></div>
      <div className="model-grid">{visible.map(item=><Card item={item} key={item.id}/>)}</div>
      {!visible.length && <p className="studio-note" role="status">{ui("No matching models.")}</p>}</>}
  </>
}
