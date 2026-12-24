'use client'
import { Label, useCopy } from '../../i18n'

import { Money, DisplayUnit } from '../../display-currency'
import { createContext, useContext, useRef } from 'react'
import { RateValues } from '../../models/model-rates'
import { VideoIcon } from '../../video/video-media'
import { SeriesMark } from '../../video/video-model-picker'
import { Icon } from './api-icon'
import { entries, providerMarks, type Entry } from './explorer-data'
import type { CatalogPrices } from './catalog-prices'

const CatalogRates = createContext<CatalogPrices>({})
export const CatalogProvider = CatalogRates.Provider

const badges = {Video:'videoPlay', Image:'photo', Workflow:'workflow', Audio:'audio'} as const
const clips:Record<string,string> = {
  'Seedance 2.5':'/effects/wild-ride', 'Wan 3.0 Prime':'/effects/studio-slide',
  'MAGI-2':'/effects/eyes-in', 'Kling 4.0':'/motion/glide', motion:'/media/coupe',
}
const featured = ['Seedance 2.5','Wan 3.0 Prime','MAGI-2','Kling 4.0','nano-rendergrid','demo','motion','sound']
  .flatMap(id=>entries.filter(entry=>entry.id===id))

export function CatalogPrice({item}:{item:Entry}) {
  const ui=useCopy()
  const rate = useContext(CatalogRates)[item.id]
  if(!rate&&item.supplierCents!=null)return <span className="catalog-rate">{ui("Supplier ·")} {item.rate.includes('From ')?ui("From "):''}<Money cents={item.supplierCents}/> / {item.unit}</span>
  if (!rate) return <span className="catalog-rate">{item.rate}</span>
  return <span className="catalog-rate" title={rate.detail}>
    <span>{ui(rate.label)}</span> <b><Money cents={rate.dollars*100} original={rate.amount}/></b> <span>/ {rate.unit}</span>
  </span>
}

export function ModelCard({item}:{item:Entry}) {
  const ui=useCopy()
  const player = useRef<HTMLVideoElement>(null)
  if (item.category === 'Models') return <a className="catalog-card catalog-llm" href={item.href}>
    <div className="catalog-llm-name">
      <img src={item.art} alt="" width="36" height="36"/>
      <div><h3>{item.name}</h3><span>{item.provider} · {item.description}</span></div>
    </div>
    <div className="llm-catalog-prices">
      <small>{ui("Catalog ·")} <DisplayUnit/> / 1M tokens</small>
      <div><RateValues modelId={item.id}/></div>
    </div>
  </a>
  const clip = clips[item.id]
  const poster = clip && item.id !== 'motion' ? clip+'.webp' : item.art
  const provider = item.id === 'nano-rendergrid' ? 'Google' : item.provider
  const name = item.id === 'nano-rendergrid' ? 'Nano Banana Pro' : item.name
  function play() {
    if (player.current && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      void player.current.play().catch(()=>{})
  }
  function stop() { player.current?.pause() }
  return <a className="catalog-card" href={item.href} onMouseEnter={play} onMouseLeave={stop} onFocus={play} onBlur={stop}>
    <div className="catalog-cover">
      {clip ? <video ref={player} src={clip+'.mp4'} style={{objectPosition:item.id === 'MAGI-2' ? 'center 23%' : undefined}} poster={poster} preload="none" muted playsInline loop aria-hidden="true"/>
        : <img alt="" src={poster} loading="lazy"/>}
      <span data-kind={item.category}><VideoIcon name={badges[item.category]}/><Label text={item.category}/></span>
    </div>
    <div className="catalog-copy">
      <h3 title={provider+' / '+name}>
        {provider === 'Kling' || provider === 'Sand AI' ? <SeriesMark series={provider === 'Kling' ? 'Kling' : 'MAGI'}/> :
          providerMarks[provider] && <img alt="" src={providerMarks[provider]}/>}
        <span>{provider.toLowerCase()} <i>/</i> {name}</span>
      </h3>
      <p title={item.description}>{item.description}</p>
      <CatalogPrice item={item}/>
    </div>
  </a>
}

export function Explore({dashboard=false}:{dashboard?:boolean}) {
  const ui=useCopy()
  return <section className="catalog-preview">
    <h2><a href="/more/api?view=explore">Explore models &amp; workflows</a></h2>
    <p>{ui("Discover and launch new models")}</p>
    <div className="catalog-grid">{featured.map(item=><ModelCard item={item} key={item.id}/>)}</div>
    <a className="catalog-all" href="/more/api?view=explore"><Icon name="explore"/>{dashboard ? ui("Explore all") : ui("View all")}</a>
  </section>
}
