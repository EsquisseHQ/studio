'use client'

import { useRef, useState } from 'react'
import { SearchIcon } from '../studio-search'
import { VideoIcon } from './video-media'
import { videoModels, videoSeries, type VideoModel } from './video-models'

export function SeriesMark({series}: {series:VideoModel['series']}) {
  const creator = series === 'Seedance' ? 'bytedance' : series === 'Gemini Omni Flash' ? 'google' : null
  const paths = {MAGI:'M6 4h12v4l-5 4 5 4v4H6v-4l5-4-5-4z',
    Kling:'m6 11 5-5a4 4 0 0 1 6 6l-5 5 M18 13l-5 5a4 4 0 0 1-6-6l5-5',
    Wan:'m2 8 4 9 4-9 4 9 6-12'}
  return <span className="vc-series-mark" aria-hidden="true">{creator ?
    <i style={{maskImage:'url(/model-creators/'+creator+'.svg)'}}/> :
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
      <path d={paths[series as keyof typeof paths]}/></svg>}</span>
}

export function VideoModelPicker({model,change}: {model:VideoModel;change:(model:VideoModel)=>void}) {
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
    return <button type="button" className="vc-model-row" key={item.name} aria-pressed={model.name === item.name}
      onClick={() => {change(item);dialog.current?.close()}}>
      <SeriesMark series={item.series}/><span><strong>{item.name}</strong><small>{highest} · {item.seconds ? item.seconds.join('–')+'s' : 'Video edit'}</small></span>
      {model.name === item.name && <b aria-hidden="true">✓</b>}
    </button>
  }
  return <>
    <button ref={trigger} type="button" className="vc-model-trigger" aria-haspopup="dialog" aria-expanded={open}
      aria-label={'Model: '+model.name} onClick={show}>
      <span className="vc-banner" data-series={model.series}>
        <strong>{model.name}</strong>
        <small>{model.seconds?'Video with sound · Up to '+model.seconds[1]+' seconds':'Edit a video using a prompt'}</small>
      </span>
      <span className="vc-model-info"><SeriesMark series={model.series}/><span><small>Model</small><strong>{model.name}</strong></span><VideoIcon name="arrow"/></span>
    </button>
    <dialog ref={dialog} className="vc-picker" aria-label="Video models" data-series={!!series}
      onClose={() => {setOpen(false);trigger.current?.focus()}}
      onClick={event => {if(event.target === event.currentTarget) {
        const bounds = event.currentTarget.getBoundingClientRect()
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) event.currentTarget.close()
      }}}>
      <header><SearchIcon/><input type="search" aria-label="Search video models" placeholder="Search models" value={query}
        onChange={event => {setQuery(event.target.value);setSeries(null)}} onKeyDown={event => {
          if(event.key==='Escape'){event.preventDefault();dialog.current?.close()}
          if (event.key === 'Enter') {
            event.preventDefault()
            if (words.length && results.length) {change(results[0]);dialog.current?.close()}
          }
        }}/><button type="button" onClick={() => dialog.current?.close()} aria-label="Close model picker"><VideoIcon name="close"/></button></header>
      <div className="vc-picker-columns"><div className="vc-picker-index">
        <h3>{words.length ? 'Search results' : 'Featured models'}</h3>
        {results.map(option)}
        {!results.length&&<p role="status">No models found.</p>}
        {!words.length && <section aria-label="All models"><h3>All models</h3>
          {videoSeries.map(family => <button key={family} type="button" className="vc-model-row" aria-expanded={series === family}
            onPointerEnter={event => {if (event.pointerType === 'mouse' && window.matchMedia('(min-width:941px)').matches) setSeries(family)}} onClick={() => setSeries(family)}>
            <SeriesMark series={family}/><strong>{family}</strong><VideoIcon name="arrow"/></button>)}
        </section>}
      </div>
      {series && <section className="vc-picker-variants" aria-label={series+' series'}>
        <button type="button" className="vc-series-back" onClick={() => {setSeries(null);dialog.current?.querySelector('input')?.focus()}}>‹ All models</button>
        <h3>{series} series</h3>{videoModels.filter(item => item.series === series).map(option)}</section>}
      </div>
    </dialog>
  </>
}
