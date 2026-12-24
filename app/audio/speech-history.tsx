import { Label } from '../i18n'
import {AudioHelp,SoundProject} from './audio-help'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { GalleryDateFilter, dayKey, matchesPeriod, periodLabel, type Period } from '../image/gallery-date-filter'
import { VideoIcon } from '../video/video-media'
import { speechModels, voiceById } from '../../lib/speech-catalog'
import { modeNames, type AudioMode, type Take } from './speech-takes'
import {modelName} from '../../lib/video-edit'
import {AudioIcon,SoundMark} from './marks'

type Props = {takes:Take[];change:(take:Take)=>void;reuse:(take:Take)=>void}
const time = (seconds:number) => Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')

function TakeRow({take,change,reuse,card}:Omit<Props,'takes'> & {take:Take;card:boolean}) {
  const audio = useRef<HTMLMediaElement|null>(null)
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
  const custom=take.job&&take.job.mode==='voice'&&take.job.reference
  const label=take.music?take.music.model:take.job?.mode==='translate'&&take.job.dubModel?take.job.dubModel:custom?'Chatterbox':take.job?take.job.mode==='sfx'?(take.tracks?.length?'Mirelo SFX 2.0':take.job.file?'MMAudio v2':'ElevenLabs SFX v2'):modelName(take.job.params):model?speechModels[model].name:'Flite'
  const name=take.music?(take.music.instrumental?'Instrumental':'Vocals'):take.job?modeNames[take.job.mode]:take.settings.voiceIds?.map(id=>voiceById(id)?.name).filter(Boolean).join(' + ') || take.settings.voice?.toUpperCase() || label
  const video=take.audio?.type.startsWith('video/')
  const [duration,setDuration]=useState(take.duration)
  const player={
    ref:(element:HTMLMediaElement|null)=>{audio.current=element},
    src:url,
    onPlay:()=>setPlaying(true),onPause:()=>setPlaying(false),
    onTimeUpdate:()=>setPosition(audio.current?.currentTime??0),
    onLoadedMetadata:()=>{if(audio.current&&Number.isFinite(audio.current.duration))setDuration(audio.current.duration)},
    onError:()=>setError(true)
  }
  const ext=video?take.audio?.type.includes('webm')?'webm':'mp4':take.settings.format
  if(card&&video)return <article className="vc-video" aria-label={name+' take'}>
    <video {...player} playsInline controls preload="metadata" aria-label={name+' result'}/>
    {!playing&&!position&&<button className="vc-play" aria-label={'Play '+name} onClick={()=>audio.current?.play().catch(()=>setError(true))}><AudioIcon name="play"/></button>}
    <div className="sp-actions">
      <button title="Like take" aria-label="Like take" aria-pressed={!!take.liked} onClick={()=>change({...take,liked:!take.liked})}><VideoIcon name="heart"/></button>
      <button title="Reuse take" aria-label="Reuse take" onClick={()=>reuse(take)}><VideoIcon name="references"/></button>
      <a aria-label="Download video" title="Download video" href={url} download={'esquisse-'+take.id+'.'+ext} onClick={()=>change({...take,downloaded:true})}><VideoIcon name="download"/></a>
    </div>
    {take.job&&take.job.mode!=='voice'&&<small className="audio-caption" title={take.script}>{take.script}{take.job.mode==='translate'&&take.job.lipSync?' · Lip sync':''}</small>}
    {error&&<small role="alert"><Label text="Playback unavailable."/></small>}
  </article>
  return <article className="sp-take" aria-label={name+' take'}>
    {!video&&<audio {...player} preload="none"/>}
    <button className="sp-play" data-voice={take.settings.voiceIds?.[0] || take.settings.voice} disabled={!url} aria-label={(playing?'Pause ':'Play ')+name} onClick={() => {
      if (playing) audio.current?.pause()
      else { setError(false);audio.current?.play().catch(() => setError(true)) }
    }}><AudioIcon name={playing?'pause':'play'}/></button>
    <div className="sp-take-name"><strong>{name}</strong><p title={take.script}>{take.script}</p></div>
    {video?<video {...player} preload="metadata" className="sp-result-video" controls playsInline aria-label={name+' result'}/>:<div className="sp-wave" title="Seek audio">
      {take.peaks.map((height,i) => <i key={i} aria-hidden="true" data-played={i/take.peaks.length < position/duration} style={{height:Math.max(7,height)+'%'}}/>)}
      <input type="range" min="0" max={duration} step=".01" value={position} aria-label={'Seek '+name} aria-valuetext={time(position)} onChange={e => {
        if (audio.current) {audio.current.currentTime=e.currentTarget.valueAsNumber;setPosition(e.currentTarget.valueAsNumber)}
      }}/>
    </div>}
    <small className="sp-time">{time(playing?position:duration)}</small>
    <span className="sp-engine">{take.music?<SoundMark name={label.startsWith('MiniMax')?'MiniMax':'ElevenLabs'}/>:custom?<AudioIcon name="voice"/>:take.job?.mode==='sfx'&&video?<VideoIcon name="film"/>:take.job?<SoundMark name="ElevenLabs"/>:model?<SoundMark name={speechModels[model].family}/>:<AudioIcon name="voice"/>}{label}</span>
    <div className="sp-actions">
      <button title="Like take" aria-label="Like take" aria-pressed={!!take.liked} onClick={() => change({...take,liked:!take.liked})}><VideoIcon name="heart"/></button>
      <button title={take.music?'Use prompt and settings':'Use voice and settings'} aria-label="Reuse take" onClick={() => reuse(take)}><VideoIcon name="references"/></button>
      {take.date && <a title="Download" aria-label={video?'Download video':'Download audio'} href={url} download={'esquisse-'+take.id+'.'+ext} onClick={() => change({...take,downloaded:true})}><VideoIcon name="download"/></a>}
    </div>{error && <small role="alert"><Label text="Playback unavailable."/></small>}
  </article>
}

export function SpeechHistory({takes,change,reuse,mode,children}:Props&{mode:AudioMode|'music';children?:React.ReactNode}) {
  const music=mode==='music'
  const gallery=mode!=='speech'&&!music
  const [allTools,showAll]=useState(false)
  const [columns,setColumns]=useState(3)
  const sfx=mode==='sfx'
  const [help,setHelp] = useState<boolean>()
  const guide=help??(gallery&&!takes.some(t=>t.job?.mode===mode))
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
    if(gallery&&(!take.date||!allTools&&take.job?.mode!==mode))continue
    if (!matchesPeriod(period,take.date,new Date()) || (activity==='Liked' && !take.liked) || (activity==='Downloaded' && !take.downloaded)) continue
    const group = take.date ? dayKey(new Date(take.date)) : 'samples'
    if (!groups.has(group)) groups.set(group,[])
    groups.get(group)!.push(take)
  }
  const showExamples=music&&!period&&activity==='All'
  return <section className="sp-history" aria-label={music?'Music history':'Speech history'} onPlayCapture={e => {
    e.currentTarget.querySelectorAll<HTMLMediaElement>('audio,video').forEach(player => {if (player!==e.target&&(!player.closest('.hf-project')||!player.closest('.hf-project')!.contains(e.target as Node))) player.pause()})
  }}>
    <header className="sp-toolbar">
      <button aria-pressed={!guide} onClick={() => setHelp(false)}><AudioIcon name={sfx?'projects':'history'}/><Label text={sfx?'My projects':'History'}/></button>
      <button aria-pressed={guide} onClick={() => {setHelp(true);setOpen(false)}}><AudioIcon name="guide"/><Label text="How it works"/></button>
      {gallery&&!sfx&&<input className="vc-size" type="range" min="1" max="4" value={5-columns} aria-label="Video size" onChange={e=>setColumns(5-e.target.valueAsNumber)}/>}
      {!sfx && <div ref={controls} className="gallery-controls"><button aria-expanded={open} onClick={() => {setHelp(false);setOpen(!open);setDates(false)}}><AudioIcon name="filter"/><Label text="Filters"/>{(activity!=='All'||period||allTools) && <i/>}</button>
        {open && <div className="gallery-filter-menu" data-pane={dates?'dates':undefined}><div className="filter-surface filter-main">
          {gallery&&<fieldset><legend><Label text="Show results from"/></legend>
            <button aria-pressed={!allTools} onClick={()=>showAll(false)}><AudioIcon name="voice"/>{modeNames[mode]}</button>
            <button aria-pressed={allTools} onClick={()=>showAll(true)}><VideoIcon name="grid"/><Label text="All audio tools"/></button>
          </fieldset>}
          <fieldset><legend><Label text="Date"/></legend><button className="sp-date" aria-expanded={dates} onClick={() => setDates(!dates)}><VideoIcon name="calendar"/>{period?periodLabel(period):'Date range'}<span className="filter-chevron"/></button></fieldset>
          <fieldset><legend><Label text="Activity"/></legend>{(['All','Liked','Downloaded'] as const).map(item =>
            <button key={item} aria-pressed={activity===item} onClick={() => setActivity(item)}><VideoIcon name={item==='All'?'grid':item==='Liked'?'heart':'download'}/><Label text={item}/></button>)}</fieldset>
        </div>{dates && <section className="filter-flyout" aria-label="Choose dates"><button className="filter-back" onClick={() => setDates(false)}><Label text="‹ Back to filters"/></button><GalleryDateFilter period={period} change={setPeriod}/></section>}</div>}
      </div>}
    </header>
    {guide ? music?<div className="sp-help"><h2><Label text="Create a track"/></h2><p><Label text="Describe the instruments, mood and tempo, or start with a sample below. Choose ElevenLabs for a timed track or MiniMax to write your own lyrics."/></p><p><Label text="Review the request before sending it to fal. Tracks stay in this browser. Download a copy to keep it."/></p></div>:gallery?<AudioHelp mode={mode}/>:<div className="sp-help"><h2>{modeNames[mode]}</h2><p><Label text="Choose a model and write your script. Seed Audio accepts one reference image or up to three voices and audio clips."/></p><p><Label text="Results are saved in this browser."/></p></div> :
      Array.from(groups,([group,entries]) => <section key={group} className="sp-group"><h2>{group==='samples'?'Voice samples':new Date(entries[0].date!).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</h2>
        <div className={gallery?'vc-gallery':undefined} style={gallery?{'--cols':columns} as CSSProperties:undefined}>
          {entries.map(take => take.tracks?.length?<SoundProject key={take.id} take={take} reuse={reuse}/>:<TakeRow key={take.id} take={take} change={change} reuse={reuse} card={gallery}/>)}
        </div></section>)}
    {(guide||showExamples)&&children}
    {!guide && !groups.size && !showExamples && (gallery&&!period&&activity==='All'&&!allTools?<div className="vc-empty">
      <i className="vc-orb">{mode==='voice'?<AudioIcon name="voice"/>:<SoundMark name={mode==='translate'?'Translate':'SFX'}/>}</i><h2>{mode==='voice'?'No voice changes yet':mode==='translate'?'No translations yet':'No projects yet'}</h2>
      <p>{sfx?'Upload a video to start':'Your audio and video results will appear here.'}</p>
    </div>:<div className="sp-help"><h2><Label text="No matching takes"/></h2><button onClick={() => {setPeriod(undefined);setActivity('All');showAll(false);setOpen(false)}}><Label text="Clear filters"/></button></div>)}
  </section>
}
