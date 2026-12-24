'use client'
import { useCopy } from '../i18n'

import { useRef, useState } from 'react'
import { SearchIcon } from '../studio-search'
import { VideoIcon } from './video-media'
import { ModelChoices, type ModelRouting } from '../studio-provider'
import { videoModels, videoSeries, type VideoModel } from './video-models'
import { SeriesMark } from './series-mark'
export { SeriesMark } from './series-mark'

export function VideoModelPicker({model,change,routing}: {model:VideoModel;change:(model:VideoModel)=>void;routing?:ModelRouting}) {
  const ui=useCopy()
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [query,setQuery] = useState('')
  const [series,setSeries] = useState<VideoModel['series'] | null>(null)
  const [open,setOpen] = useState(false)
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results = words.length ? videoModels.filter(item => words.every(word => item.name.toLowerCase().includes(word))) :
    videoModels.filter(item => item.seconds)

  function show() {
    const panel = dialog.current!
    const rect = trigger.current!.getBoundingClientRect()
    panel.style.setProperty('--picker-left',Math.round(rect.right + 14)+'px')
    panel.style.setProperty('--picker-top',Math.max(12,Math.min(rect.top,innerHeight-Math.min(475,innerHeight*.6)-62))+'px')
    setSeries(null)
    setQuery('')
    panel.showModal()
    setOpen(true)
    panel.querySelector('input')?.focus()
  }
  function option(item:VideoModel) {
    const highest = item.qualities[item.qualities.length-1]
    return <button type="button" className="vc-model-row" key={item.name} aria-pressed={!routing?.mode && model.name === item.name}
      onClick={() => {change(item);dialog.current?.close()}}>
      <SeriesMark series={item.series}/><span><strong>{item.name}</strong><small>{highest} · {item.seconds ? item.seconds.join('–')+'s' : 'Video edit'}</small></span>
      {!routing?.mode && model.name === item.name && <b aria-hidden="true">✓</b>}
    </button>
  }
  return <>
    <button ref={trigger} type="button" className="vc-model-trigger" aria-haspopup="dialog" aria-expanded={open}
      aria-label={'Model: '+(routing?.label??model.name)} onClick={show}>
      <span className="vc-banner" data-series={model.series}>
        <strong>{routing?.label??model.name}</strong>
        <small>{routing?.mode?ui("Compare compatible video models"):model.seconds?'Video with sound · Up to '+model.seconds[1]+' seconds':ui("Edit a video using a prompt")}</small>
      </span>
      <span className="vc-model-info"><SeriesMark series={model.series}/><span><small>{ui("Model")}</small><strong>{routing?.label??model.name}</strong></span><VideoIcon name="arrow"/></span>
    </button>
    <dialog ref={dialog} className="vc-picker" aria-label={ui("Video models")} data-series={!!series}
      onClose={() => {setOpen(false);trigger.current?.focus()}}
      onClick={event => {if(event.target === event.currentTarget) {
        const bounds = event.currentTarget.getBoundingClientRect()
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) event.currentTarget.close()
      }}}>
      <header><SearchIcon/><input type="search" aria-label={ui("Search video models")} placeholder={ui("Search models")} value={query}
        onChange={event => {setQuery(event.target.value);setSeries(null)}} onKeyDown={event => {
          if(event.key==='Escape'){event.preventDefault();dialog.current?.close()}
          if (event.key === 'Enter') {
            event.preventDefault()
            if (words.length && results.length) {change(results[0]);dialog.current?.close()}
          }
        }}/><button type="button" onClick={() => dialog.current?.close()} aria-label={ui("Close model picker")}><VideoIcon name="close"/></button></header>
      <div className="vc-picker-columns"><div className="vc-picker-index">
        {routing && !words.length && <ModelChoices routing={routing} close={()=>dialog.current?.close()}/>}
        <h3>{words.length ? ui("Search results") : ui("Featured models")}</h3>
        {results.map(option)}
        {!results.length&&<p role="status">{ui("No models found.")}</p>}
        {!words.length && <section aria-label={ui("All models")}><h3>{ui("All models")}</h3>
          {videoSeries.map(family => <button key={family} type="button" className="vc-model-row" aria-expanded={series === family}
            onPointerEnter={event => {if (event.pointerType === 'mouse' && window.matchMedia('(min-width:941px)').matches) setSeries(family)}} onClick={() => setSeries(family)}>
            <SeriesMark series={family}/><strong>{family}</strong><VideoIcon name="arrow"/></button>)}
        </section>}
      </div>
      {series && <section className="vc-picker-variants" aria-label={series+' series'}>
        <button type="button" className="vc-series-back" onClick={() => {setSeries(null);dialog.current?.querySelector('input')?.focus()}}>{ui("‹ All models")}</button>
        <h3>{series} {ui("series")}</h3>{videoModels.filter(item => item.series === series).map(option)}</section>}
      </div>
    </dialog>
  </>
}
