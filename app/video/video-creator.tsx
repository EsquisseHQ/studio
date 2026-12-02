'use client'

import { useEffect, useRef, useState } from 'react'
import { VideoHistory } from './video-history'
import type { HistoryFilters } from './history-controls'
import { FilePreview, UploadTile, VideoIcon } from './video-media'
import { VideoModelPicker } from './video-model-picker'
import { defaultRatios, videoModels, type VideoModel } from './video-models'
import { ShotChoice, ShotSettings } from './shot-settings'
import './video.css'

type Settings = {model:string; duration:string; ratio:string; quality:string; sound:boolean; count:number}
type InputMode = 'References'|'Frames'
export type Draft = Settings & {id:string; createdAt:string; prompt:string; media:File[]; mode:InputMode|'Video edit'}
const initial: Settings = {model:'MAGI-2',duration:'9s',ratio:'9:16',quality:'1080p',sound:true,count:1}

export function VideoCreator({study}: {study?:string}) {
  const [settings,setSettings] = useState(initial)
  const [mode,setMode] = useState<InputMode>('References')
  const [sourceVideo,setSourceVideo] = useState<File|null>(null)
  const [refs,setRefs] = useState<File[]>([])
  const [frames,setFrames] = useState<(File|null)[]>([null,null])
  const [error,setError] = useState('')
  const [prompt,setPrompt] = useState('')
  useEffect(()=>{
    const battlePrompt = new URLSearchParams(window.location.hash.slice(1)).get('prompt')
    if (battlePrompt) setPrompt(battlePrompt)
  },[])
  const [drafts,setDrafts] = useState<Draft[]>([])
  const [help,setHelp] = useState(false)
  const [filters,setFilters] = useState<HistoryFilters>({})
  const historyPanel = useRef<HTMLElement>(null)
  const model = videoModels.find(item => item.name === settings.model)!
  const edit = !model.seconds
  function changeModel(next:VideoModel) {
    setSettings(previous => ({...previous,model:next.name,
      ratio:!next.seconds || (next.ratios ?? defaultRatios).includes(previous.ratio) ? previous.ratio : initial.ratio,
      quality:next.qualities.includes(previous.quality) ? previous.quality : next.qualities[next.qualities.length-1],
      duration:next.seconds ? Math.max(next.seconds[0],Math.min(next.seconds[1],parseInt(previous.duration) || 9))+'s' : 'Source duration'}))
    setError('')
  }
  function update<K extends keyof Settings>(key:K,value:Settings[K]) {
    setSettings(previous => ({...previous,[key]:value}))
  }
  function addRefs(files:File[]) {
    const next = [...refs]
    let message = ''
    for (const file of files) {
      const kind = file.type.split('/')[0]
      if (!['image','video','audio'].includes(kind)) { message = 'Choose an image, video or audio file.'; continue }
      if (next.filter(f => f.type.startsWith(kind+'/')).length >= (kind === 'image' ? 10 : 5)) {
        message = 'Use up to 10 images, 5 videos and 5 audio files.'; continue
      }
      next.push(file)
    }
    setRefs(next)
    setError(message)
  }
  function preview() {
    if (!prompt.trim() || (edit && !sourceVideo)) return
    const entry:Draft = {...settings,id:crypto.randomUUID(),createdAt:new Date().toISOString(),prompt:prompt.trim(),mode:edit ? 'Video edit' : mode,
      ratio:edit ? 'Source ratio' : settings.ratio,
      media:edit && sourceVideo ? [sourceVideo] : mode === 'References' ? [...refs] : frames.filter((file):file is File => file !== null)}
    setDrafts(previous => [entry,...previous])
    setFilters({})
    setHelp(false)
    historyPanel.current?.querySelector('.vc-feed')?.scrollTo(0,0)
    if (window.matchMedia('(max-width: 720px)').matches) {
      requestAnimationFrame(() => historyPanel.current?.scrollIntoView({block:'start'}))
    }
  }

  return <main className="vc" aria-label="Video Studio">
    <form className="vc-sidebar" aria-label="Create a video" onSubmit={event => {event.preventDefault();preview()}}>
      <header className="vc-side-head"><h1>Create Video</h1></header>
      <div className="vc-scroll">
        <div className="vc-banner"><span>General</span><strong>{settings.model}</strong></div>
        {edit ? <div className="vc-media-box">{sourceVideo ? <div className="vc-source-video"><VideoIcon name="camera"/><span>{sourceVideo.name}</span>
          <button type="button" aria-label="Remove source video" onClick={() => setSourceVideo(null)}><VideoIcon name="close"/></button></div> :
          <UploadTile label="Add source video" accept="video/*" add={files => {
            if (!files.length) return
            if (!files[0].type.startsWith('video/')) {setError('Choose a video to edit.');return}
            setSourceVideo(files[0]);setError('')
          }}/>}</div> : <><div className="vc-segment" role="group" aria-label="Input mode">
          {(['References','Frames'] as const).map(item => <button key={item} type="button" aria-pressed={mode === item}
            onClick={() => {setMode(item);setError('')}}><VideoIcon name={item === 'References' ? 'references' : 'frames'}/>{item}</button>)}
        </div>
        {mode === 'References' ? <div className={'vc-media-box' + (refs.length ? ' filled' : '')}>
          <UploadTile label="Add references" accept="image/*,video/*,audio/*" multiple add={addRefs} small={!!refs.length}/>
          {refs.map((file,index) => <div className="vc-thumb" key={index}><FilePreview file={file}/>
            <button type="button" aria-label={'Remove '+file.name} onClick={() => setRefs(refs.filter((_,i) => i !== index))}><VideoIcon name="close"/></button>
          </div>)}
        </div> : <div className="vc-frames">{['First frame','Last frame'].map((label,index) => {
          const file = frames[index]
          return <div key={label} className="vc-frame">{file ? <><FilePreview file={file}/><span>{label}</span>
            <button type="button" aria-label={'Remove '+label} onClick={() => setFrames(frames.map((f,i) => i === index ? null : f))}><VideoIcon name="close"/></button></> :
            <UploadTile label={label} accept="image/*" add={files => {
              if (!files.length) return
              if (!files[0].type.startsWith('image/')) {setError('Choose an image for this frame.');return}
              setError('');setFrames(frames.map((f,i) => i === index ? files[0] : f))
            }}/>}</div>
        })}</div>}</>}
        {error && <p role="alert">{error}</p>}
        <div className="vc-prompt"><label htmlFor="vc-prompt"><VideoIcon name="prompt"/>Prompt</label>
          <textarea id="vc-prompt" placeholder="Describe the shot, movement and sound…" value={prompt} onChange={e => setPrompt(e.target.value)}/>
          <button type="button" aria-label="Generate audio" aria-pressed={settings.sound} onClick={() => update('sound',!settings.sound)}><VideoIcon name="audio"/>Sound {settings.sound ? 'on' : 'off'}</button>
        </div>
        <VideoModelPicker model={model} change={changeModel}/>
        {model.seconds && <ShotSettings seconds={model.seconds} duration={parseInt(settings.duration)} ratio={settings.ratio}
          ratios={model.ratios ?? defaultRatios} onDuration={value => update('duration',value+'s')} onRatio={value => update('ratio',value)}/>}
        <ShotChoice label="Quality" value={settings.quality} options={model.qualities} onChange={v => update('quality',v)}/>
        <div className="vc-count"><button type="button" aria-label="Fewer generations" disabled={settings.count <= 1} onClick={() => update('count',settings.count-1)}>−</button>
          <span>{settings.count} generation{settings.count > 1 ? 's' : ''}</span><button type="button" aria-label="More generations" disabled={settings.count >= 4} onClick={() => update('count',settings.count+1)}>+</button></div>
      </div>
      <footer><button className="vc-primary" disabled={!prompt.trim() || (edit && !sourceVideo)}><VideoIcon name="film"/>Preview draft</button></footer>
    </form>

    <section ref={historyPanel} className="vc-workspace" aria-label="Video history">
      <VideoHistory drafts={drafts} study={study} filters={filters} setFilters={setFilters} help={help} setHelp={setHelp}/>
    </section>
  </main>
}
