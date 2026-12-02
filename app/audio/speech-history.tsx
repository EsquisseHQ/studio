import { useEffect, useRef, useState } from 'react'
import { GalleryDateFilter, dayKey, matchesPeriod, periodLabel, type Period } from '../image/gallery-date-filter'
import { VideoIcon } from '../video/video-media'
import { speechModels, voiceById } from '../../lib/speech-catalog'
import type { Take } from './speech-takes'

type Props = {takes:Take[];change:(take:Take)=>void;reuse:(take:Take)=>void}
const time = (seconds:number) => Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')

function TakeRow({take,change,reuse}:Omit<Props,'takes'> & {take:Take}) {
  const audio = useRef<HTMLAudioElement>(null)
  const [url,setUrl] = useState(take.src)
  const [playing,setPlaying] = useState(false)
  const [position,setPosition] = useState(0)
  const [error,setError] = useState(false)
  useEffect(() => {
    if (!take.audio) return
    const src = URL.createObjectURL(take.audio)
    setUrl(src)
    return () => URL.revokeObjectURL(src)
  },[take.audio])
  const model=take.settings.model
  const label=model ? speechModels[model].name : 'Flite'
  const name=take.settings.voiceIds?.map(id=>voiceById(id)?.name).filter(Boolean).join(' + ') || take.settings.voice?.toUpperCase() || label
  return <article className="sp-take" aria-label={name+' take'}>
    <audio ref={audio} src={url} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onTimeUpdate={e => setPosition(e.currentTarget.currentTime)} onError={() => setError(true)}/>
    <button className="sp-play" data-voice={take.settings.voiceIds?.[0] || take.settings.voice} disabled={!url} aria-label={(playing?'Pause ':'Play ')+name} onClick={() => {
      if (playing) audio.current?.pause()
      else { setError(false);audio.current?.play().catch(() => setError(true)) }
    }}>{playing ? 'Ⅱ' : '▶'}</button>
    <div className="sp-take-name"><strong>{name}</strong><p title={take.script}>{take.script}</p></div>
    <div className="sp-wave" title="Seek audio">
      {take.peaks.map((height,i) => <i key={i} aria-hidden="true" data-played={i/take.peaks.length < position/take.duration} style={{height:Math.max(7,height)+'%'}}/>)}
      <input type="range" min="0" max={take.duration} step=".01" value={position} aria-label={'Seek '+name} aria-valuetext={time(position)} onChange={e => {
        if (audio.current) {audio.current.currentTime=e.currentTarget.valueAsNumber;setPosition(e.currentTarget.valueAsNumber)}
      }}/>
    </div>
    <small className="sp-time">{time(playing?position:take.duration)}</small>
    <span className="sp-engine"><VideoIcon name="audio"/>{take.date?label:"ElevenLabs"}</span>
    <div className="sp-actions">
      <button title="Like take" aria-label="Like take" aria-pressed={!!take.liked} onClick={() => change({...take,liked:!take.liked})}><VideoIcon name="heart"/></button>
      <button title="Use voice and settings" aria-label="Reuse take" onClick={() => reuse(take)}><VideoIcon name="references"/></button>
      {take.date && <a title="Download audio" aria-label="Download audio" href={url} download={'esquisse-'+take.id+'.'+take.settings.format} onClick={() => change({...take,downloaded:true})}><VideoIcon name="download"/></a>}
    </div>{error && <small role="alert">Playback unavailable.</small>}
  </article>
}

export function SpeechHistory({takes,change,reuse}:Props) {
  const [help,setHelp] = useState(false)
  const [open,setOpen] = useState(false)
  const [dates,setDates] = useState(false)
  const [period,setPeriod] = useState<Period>()
  const [activity,setActivity] = useState('All')
  const controls = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    function dismiss(e:PointerEvent) {if (!controls.current?.contains(e.target as Node)) setOpen(false)}
    function escape(e:KeyboardEvent) {
      if (e.key!=='Escape') return
      if (dates) {
        setDates(false)
        requestAnimationFrame(() => controls.current?.querySelector<HTMLButtonElement>('.sp-date')?.focus())
      } else {
        setOpen(false)
        controls.current?.querySelector('button')?.focus()
      }
    }
    document.addEventListener('pointerdown',dismiss)
    document.addEventListener('keydown',escape)
    return () => {document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',escape)}
  },[open,dates])
  const groups = new Map<string,Take[]>()
  for (const take of takes) {
    if (!matchesPeriod(period,take.date,new Date()) || (activity==='Liked' && !take.liked) || (activity==='Downloaded' && !take.downloaded)) continue
    const group = take.date ? dayKey(new Date(take.date)) : 'samples'
    if (!groups.has(group)) groups.set(group,[])
    groups.get(group)!.push(take)
  }
  return <section className="sp-history" aria-label="Speech history" onPlayCapture={e => {
    e.currentTarget.querySelectorAll('audio').forEach(player => {if (player!==e.target) player.pause()})
  }}>
    <header className="sp-toolbar">
      <button aria-pressed={!help} onClick={() => setHelp(false)}><VideoIcon name="folder"/>History</button>
      <button aria-pressed={help} onClick={() => {setHelp(true);setOpen(false)}}><VideoIcon name="book"/>How it works</button>
      {!help && <div ref={controls} className="gallery-controls"><button aria-expanded={open} onClick={() => {setOpen(!open);setDates(false)}}><VideoIcon name="filter"/>Filters{(activity!=='All'||period) && <i/>}</button>
        {open && <div className="gallery-filter-menu" data-pane={dates?'dates':undefined}><div className="filter-surface filter-main">
          <fieldset><legend>Date</legend><button className="sp-date" aria-expanded={dates} onClick={() => setDates(!dates)}><VideoIcon name="calendar"/>{period?periodLabel(period):'Date range'}<span className="filter-chevron"/></button></fieldset>
          <fieldset><legend>Activity</legend>{(['All','Liked','Downloaded'] as const).map(item =>
            <button key={item} aria-pressed={activity===item} onClick={() => setActivity(item)}><VideoIcon name={item==='All'?'grid':item==='Liked'?'heart':'download'}/>{item}</button>)}</fieldset>
        </div>{dates && <section className="filter-flyout" aria-label="Choose dates"><button className="filter-back" onClick={() => setDates(false)}>‹ Back to filters</button><GalleryDateFilter period={period} change={setPeriod}/></section>}</div>}
      </div>}
    </header>
    {help ? <div className="sp-help"><h2>Make a voice take</h2><p>Open Upload media to audition a voice or attach references. Choose a speech model, write your script and select Generate.</p><p>Seed Audio accepts a reference image or up to three voices and audio clips. Your recorded takes appear here with playback, favorites and download.</p></div> :
      Array.from(groups,([group,entries]) => <section key={group} className="sp-group"><h2>{group==='samples'?'Voice samples':new Date(entries[0].date!).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</h2>
        {entries.map(take => <TakeRow key={take.id} take={take} change={change} reuse={reuse}/>)}</section>)}
    {!help && !groups.size && <div className="sp-help"><h2>No matching takes</h2><button onClick={() => {setPeriod(undefined);setActivity('All');setOpen(false)}}>Clear filters</button></div>}
  </section>
}
