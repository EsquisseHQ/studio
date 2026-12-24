'use client'
import { useCopy } from '../i18n'

import { Money } from '../display-currency'
import { useEffect, useRef, useState } from 'react'
import { tokenMetrics, type PriceRow, type TokenModel } from '../../lib/price-comparison'
import { money } from '../../lib/types'
import { VideoIcon } from '../video/video-media'
import { PricingMark } from './pricing-mark'
import { ConnectProvider } from './pricing-connections'

export const catalogReference = 'Catalog reference'
const providerDomains:Record<string,string> = {
  fal:'fal.ai', Higgsfield:'higgsfield.ai', 'Kie AI':'kie.ai', Krea:'krea.ai', OpenArt:'openart.ai',
  OpenRouter:'openrouter.ai', Sume:'sume.com', WaveSpeed:'wavespeed.ai',
  Rendergrid:'rendergrid.io', 'GetVibe White':'getvibeapi.com', 'Google Cloud':'cloud.google.com',
}

export function ProviderMark({name}:{name:string}) {
  const domain=providerDomains[name]
  return <span className="pc-provider-mark" aria-hidden="true">{domain || name==='Esquisse'
    ? <img src={domain ? '/competitors/'+domain+'.png' : '/esquisse-logo.png'} alt="" width="20" height="20"/>
    : <VideoIcon name={name===catalogReference?'book':'grid'}/>}</span>
}

export function ProviderPicker({providers,selected,onChange}:{providers:string[];selected:string[];onChange:(names:string[])=>void}) {
  const ui=useCopy()
  const menu = useRef<HTMLDetailsElement>(null)
  useEffect(()=>{
    function dismiss(event:PointerEvent) {
      if (menu.current && !menu.current.contains(event.target as Node)) menu.current.open=false
    }
    document.addEventListener('pointerdown',dismiss)
    return ()=>document.removeEventListener('pointerdown',dismiss)
  },[])
  return <details className="pc-providers" ref={menu} onKeyDown={event=>{
    if(event.key==='Escape' && menu.current?.open) {
      menu.current.open=false
      menu.current.querySelector('summary')?.focus()
    }
  }}>
    <summary aria-label={'Compare with providers: '+(selected.join(', ') || 'none selected')}>
      {selected.length ? <span className="pc-mark-stack">{selected.slice(0,3).map(name=><ProviderMark key={name} name={name}/>)}</span> : <VideoIcon name="sliders"/>}
      {selected.length===1 ? selected[0] : selected.length ? selected.length+' providers' : ui("Choose providers")}
      <span className="pc-disclose"><VideoIcon name="arrow"/></span>
    </summary>
    <fieldset><legend>{ui("Compare with")}</legend>
      {providers.map(name=><label key={name}><input type="checkbox" checked={selected.includes(name)}
        onChange={event=>onChange(event.target.checked ? [...selected,name] : selected.filter(item=>item!==name))}/>
        <ProviderMark name={name}/>{name}<span aria-hidden="true" className="pc-pick-check"><VideoIcon name="check"/></span></label>)}
    </fieldset>
  </details>
}

type Quote = {label:string; url:string; cents:number|null; estimated?:boolean; note?:string; plan?:string; planUrl?:string}
type Line = {id:string; name:string; mark:PriceRow['mark']; unit:string; cents:number|null; estimated?:boolean; quotes:Map<string,Quote>}
const rate = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:6})

function mediaLine(row:PriceRow):Line {
  const supplier=row.suppliers[0]
  const quotes=new Map<string,Quote>()
  for(const offer of row.offers) {
    const cents=offer.cents ?? offer.planCents ?? null
    const plan=offer.planCents!=null ? offer.plan ?? 'Subscription' : undefined
    const label=cents===null ? offer.display ?? '—' : (offer.estimated && !plan?'≈ ':'')+money(cents,'USD')
    quotes.set(offer.name,{label,url:offer.url,cents,estimated:!!plan || offer.estimated,note:offer.terms,plan,planUrl:offer.planUrl})
  }
  return {id:row.category+'/'+row.id,name:row.name,mark:row.mark,unit:row.unit,estimated:supplier?.estimated,
    cents:supplier?.cents!=null && row.fee!==null ? supplier.cents+row.fee : null,quotes}
}

function tokenLines(model:TokenModel):Line[] {
  return tokenMetrics.map((metric,index)=>{
    const quotes=new Map<string,Quote>()
    for(const source of [{name:catalogReference,url:model.source,rates:model.catalog},...model.platforms]) {
      const value=source.rates[index]
      if(value!==null) quotes.set(source.name,{label:rate.format(value),url:source.url,cents:value*100})
    }
    return {id:'token/'+model.id+'/'+index,name:model.name,mark:{src:'/model-creators/'+model.icon},unit:metric+' · 1M tokens',cents:null,quotes}
  })
}

function difference(line:Line,quote:Quote) {
  if(line.cents===null || quote.cents===null) return null
  if(line.cents===quote.cents) return line.estimated || quote.estimated ? '≈ Same price' : 'Same price'
  if(quote.cents===0) return null
  const percent=Math.abs(100*(line.cents-quote.cents)/quote.cents).toLocaleString('en-US',{maximumFractionDigits:1})
  return (line.estimated || quote.estimated ? '≈ ' : '')+'Esquisse '+percent+'% '+(line.cents<quote.cents?'lower':'higher')
}

export function ProviderComparison({rows,models,selected}:{rows:PriceRow[];models:TokenModel[];selected:string[]}) {
  const ui=useCopy()
  const [page,setPage]=useState(0)
  const lines=[...rows.map(mediaLine),...models.flatMap(tokenLines)]
  const size=12
  const start=page*size
  const visible=lines.slice(start,start+size)
  const hasPlan=visible.some(line=>selected.some(name=>line.quotes.get(name)?.plan))
  if (!lines.length) return null
  return <section className="pc-matrix">
    <h2>{ui("Compare prices with others")}</h2>
    <div className="pc-matrix-frame">
      <div className="pc-matrix-scroll" tabIndex={0} role="region" aria-label={ui("Provider comparison")}>
        <table aria-label={ui("Prices by provider")}>
          <thead><tr><th scope="col"><span className="pc-matrix-label"><VideoIcon name="grid"/>{ui("Model / configuration")}</span></th>
            {['Esquisse',...selected].map(name=><th scope="col" key={name}><span className="pc-matrix-label"><ProviderMark name={name}/>{name}<ConnectProvider name={name}/></span></th>)}</tr></thead>
          <tbody>{visible.map(line=><tr key={line.id}>
            <th scope="row"><span className="pc-matrix-label">
              <span className="pc-model-mark" aria-hidden="true"><PricingMark mark={line.mark}/></span>
              <span>{line.name}<small>{line.unit}</small></span>
            </span></th>
            <td>{line.cents===null?ui("Unpublished"):<Money cents={line.cents} original={(line.estimated?'≈ ':'')+money(line.cents,'USD')}/>}</td>
            {selected.map(name=>{
              const quote=line.quotes.get(name)
              if (!quote) return <td key={name}><span aria-label={ui("No comparable quote")}>—</span></td>
              const value=quote.cents==null?quote.label:<Money cents={quote.cents} original={quote.label}/>
              return <td key={name}>{quote.plan ? <details className="pc-plan-quote">
                <summary aria-label={quote.label+' – subscription estimate, show plan details'}>{value}<sup>*</sup></summary>
                <div><strong>{quote.plan}</strong><p>{quote.note}</p><a href={quote.planUrl ?? quote.url} target="_blank" rel="noreferrer">{ui("Source ↗")}</a></div>
              </details> : <a href={quote.url} target="_blank" rel="noreferrer" title={quote.note}>{value}</a>}
                <small>{difference(line,quote)}</small></td>
            })}
          </tr>)}</tbody>
        </table>
      </div>
      {hasPlan && <p className="pc-plan-note">{ui("* Estimated unit price with a subscription. Select the price for plan details.")}</p>}
      <footer><span aria-live="polite">{start+1}–{Math.min(start+size,lines.length)} {ui("of")} {lines.length} {ui("rates")}</span>
        <nav aria-label={ui("Comparison pages")}><button type="button" disabled={!page} onClick={()=>setPage(page-1)}>{ui("Previous")}</button>
          <button type="button" disabled={start+size>=lines.length} onClick={()=>setPage(page+1)}>{ui("Next")}</button></nav>
      </footer>
    </div>
  </section>
}
