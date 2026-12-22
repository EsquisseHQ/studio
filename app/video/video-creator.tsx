'use client'
import { useStudioProvider } from '../studio-provider'

import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { authClient } from '../../lib/auth-client'
import type {ClipUse} from './community'
import { VideoHistory, type HistoryView } from './video-history'
import type { HistoryFilters } from './history-controls'
import { FilePreview, UploadTile, VideoIcon } from './video-media'
import { VideoModelPicker } from './video-model-picker'
import { defaultRatios, videoModels, type VideoModel } from './video-models'
import { ShotChoice, ShotSettings } from './shot-settings'
import {VideoTabs,useVideoState} from './video-session'

type Settings = {model:string; duration:string; ratio:string; quality:string; sound:boolean; count:number}
type InputMode = ClipUse|'Frames'
export type Draft = Settings & {id:string; createdAt:string; prompt:string; media:File[]; mode:InputMode|'Video edit'}
const initial: Settings = {model:'Happy Wan',duration:'9s',ratio:'9:16',quality:'1080p',sound:true,count:1}

function settingsForModel(previous:Settings, next:VideoModel): Settings {
  return {...previous, model:next.name,
    ratio:!next.seconds || (next.ratios ?? defaultRatios).includes(previous.ratio) ? previous.ratio : initial.ratio,
    quality:next.qualities.includes(previous.quality) ? previous.quality : next.qualities[next.qualities.length-1],
    duration:next.seconds ? Math.max(next.seconds[0],Math.min(next.seconds[1],parseInt(previous.duration) || 9))+'s' : 'Source duration'}
}

export function VideoCreator({study}: {study?:string}) {
  const shortcut=useSearchParams().get('model')
  const initialModel=shortcut==='happy-wan'?'Happy Wan':shortcut
  const [settings,setSettings] = useVideoState<Settings>('create.settings',() => {
    const selected = videoModels.find(item => item.name === initialModel)
    return selected ? settingsForModel(initial,selected) : initial
  })
  useEffect(()=>{
    const selected=videoModels.find(item=>item.name===initialModel)
    if(selected)setSettings(prev=>prev.model===selected.name?prev:settingsForModel(prev,selected))
  },[initialModel,setSettings])
  const [mode,setMode] = useVideoState<InputMode>('create.mode','References')
  const provider=useStudioProvider('video',settings.count)
  const [sourceVideo,setSourceVideo] = useVideoState<File|null>('create.sourceVideo',null)
  const [refs,setRefs] = useVideoState<File[]>('create.refs',[])
  const [frames,setFrames] = useVideoState<(File|null)[]>('create.frames',[null,null])
  const [error,setError] = useState('')
  const [prompt,setPrompt] = useVideoState('create.prompt','')
  const session=authClient.useSession()
  const owner=session.data?.user.id??null
  useEffect(()=>{
    if(session.isPending||!new URLSearchParams(location.hash.slice(1)).has('board'))return
    let active=true
    void import('../canvas/draft').then(m=>m.canvasFiles(owner,'video')).then(files=>{
      if(active&&files.length)addRefs(files)
    }).catch(()=>{if(active)setError('Could not load Canvas references.')})
    return ()=>{active=false}
  },[session.isPending,owner])
  useEffect(()=>{
    const battlePrompt = new URLSearchParams(window.location.hash.slice(1)).get('prompt')
    if (battlePrompt) setPrompt(battlePrompt)
  },[])
  const [drafts,setDrafts] = useVideoState<Draft[]>('create.drafts',[])
  const [view,setView] = useVideoState<HistoryView>('create.view',study?'generations':'community')
  const [filters,setFilters] = useVideoState<HistoryFilters>('create.filters',{})
  const historyPanel = useRef<HTMLElement>(null)
  const model = videoModels.find(item => item.name === settings.model)!
  const happy=model.name==='Happy Wan'
  const modes:InputMode[]=!model.seconds?['Edit']:happy?['References','Frames','Edit','Extend']:['References','Frames']
  const activeMode=modes.includes(mode)?mode:modes[0]
  const edit=activeMode==='Edit'
  const videoMode=edit||activeMode==='Extend'
  const caps=happy?[50,10,10]:[10,5,5]
  const types=['image','video','audio']
  const hint=caps[0]+' images, '+caps[1]+' videos and '+caps[2]+' audio clips'
  const overLimit=activeMode==='References'&&types.some((type,i)=>refs.filter(f=>f.type.startsWith(type+'/')).length>caps[i])
  function chooseClip(file:File,next:ClipUse){
    if(!modes.includes(next))changeModel(videoModels.find(m=>m.name==='Happy Wan')!)
    if(next==='References')addRefs([file])
    else {setSourceVideo(file);setError('')}
    setMode(next)
    const panel=historyPanel.current?.closest('main')?.querySelector('.vc-scroll')
    requestAnimationFrame(()=>{
      panel?.scrollTo(0,0)
      if(matchMedia('(max-width:760px)').matches)window.scrollTo(0,0)
    })
  }
  function changeModel(next:VideoModel) {
    // Keep an existing model shortcut in sync when the picker changes it.
    const url=new URL(location.href)
    if(url.searchParams.has('model')){
      url.searchParams.set('model',next.name)
      history.replaceState(null,'',url)
    }
    setSettings(previous => settingsForModel(previous,next))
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
      if (!types.includes(kind)) { message = 'Choose an image, video or audio file.'; continue }
      if (next.filter(f => f.type.startsWith(kind+'/')).length >= caps[types.indexOf(kind)]) {
        message = 'Use up to '+hint+'.'; continue
      }
      next.push(file)
    }
    setRefs(next)
    setError(message)
  }
  function preview() {
    if(provider.preview)return
    if (!prompt.trim() || overLimit || (videoMode && !sourceVideo)) return
    const entry:Draft = {...settings,id:crypto.randomUUID(),createdAt:new Date().toISOString(),prompt:prompt.trim(),mode:edit ? 'Video edit' : activeMode,duration:edit?'Source duration':settings.duration,
      ratio:videoMode ? 'Source ratio' : settings.ratio,
      media:videoMode && sourceVideo ? [sourceVideo] : activeMode === 'References' ? [...refs] : frames.filter((file):file is File => file !== null)}
    setDrafts(previous => [entry,...previous])
    setFilters({})
    setView('generations')
    historyPanel.current?.querySelector('.vc-feed')?.scrollTo(0,0)
    if (window.matchMedia('(max-width: 760px)').matches) {
      requestAnimationFrame(() => historyPanel.current?.scrollIntoView({block:'start'}))
    }
  }

  return <main className="vc" aria-label="Video Studio">
    <form className="vc-sidebar" aria-label="Create a video" onSubmit={event => {event.preventDefault();preview()}}>
      <VideoTabs active="create"/>
      <div className="vc-scroll">
        <VideoModelPicker model={model} change={changeModel}/>
        <div className="vc-segment" role="group" aria-label="Input mode" data-count={modes.length}>
          {modes.map(item=><button type="button" key={item} aria-pressed={activeMode===item}
            onClick={()=>{setMode(item);setError('')}}>{item}</button>)}
        </div>
        {videoMode ? <div className="vc-media-box">{sourceVideo ? <div className="vc-source-video"><FilePreview file={sourceVideo} large/><span>{sourceVideo.name}</span>
          <button type="button" aria-label="Remove source video" onClick={() => setSourceVideo(null)}><VideoIcon name="close"/></button></div> :
          <UploadTile label="Add source video" accept="video/*" add={files => {
            if (!files.length) return
            if (!files[0].type.startsWith('video/')) {setError('Choose a video to edit.');return}
            setSourceVideo(files[0]);setError('')
          }}/>}</div> : activeMode === 'References' ? <div className={'vc-media-box' + (refs.length ? ' filled' : '')}>
          <UploadTile label="Add references" accept="image/*,video/*,audio/*" multiple hint={'Add up to '+hint+'.'} add={addRefs} small={!!refs.length}/>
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
        })}</div>}
        {(error||overLimit)&&<p role="alert">{error||'Remove extra references. This model allows '+hint+'.'}</p>}
        <div className="vc-prompt"><label htmlFor="vc-prompt">Prompt</label>
          <textarea id="vc-prompt" placeholder={edit?"Describe what to change in the video…":videoMode?"Describe what happens after the last frame…":"Describe the shot, movement and sound…"} value={prompt} onChange={e => setPrompt(e.target.value)}/>
          <button type="button" aria-label="Generate audio" aria-pressed={settings.sound} onClick={() => update('sound',!settings.sound)}><VideoIcon name="audio"/>Sound {settings.sound ? 'on' : 'off'}</button>
        </div>
        {!edit&&model.seconds && <ShotSettings seconds={model.seconds} duration={parseInt(settings.duration)} ratio={settings.ratio}
          ratios={videoMode?[]:model.ratios ?? defaultRatios} onDuration={value => update('duration',value+'s')} onRatio={value => update('ratio',value)}/>}
        <ShotChoice label="Quality" value={settings.quality} options={model.qualities} onChange={v => update('quality',v)}/>
        <div className="vc-count"><button type="button" aria-label="Fewer generations" disabled={settings.count <= 1} onClick={() => update('count',settings.count-1)}>−</button>
          <span>{settings.count} generation{settings.count > 1 ? 's' : ''}</span><button type="button" aria-label="More generations" disabled={settings.count >= 4} onClick={() => update('count',settings.count+1)}>+</button></div>
      </div>
      <footer>
        <a className="vc-mcp" href="/mcp" target="_blank" rel="noreferrer"><VideoIcon name="code"/>Try via MCP<VideoIcon name="arrow"/></a>
        {provider.picker({price:'Local draft'})}
        {provider.preview ? provider.simulate('vc-primary') : <button className="vc-primary" disabled={!prompt.trim() || overLimit || (videoMode && !sourceVideo)}><VideoIcon name="film"/>Preview draft</button>}
      </footer>
    </form>

    <section ref={historyPanel} className="vc-workspace" aria-label="Video history">
      <VideoHistory drafts={drafts} study={study} filters={filters} setFilters={setFilters} view={view} setView={setView} use={chooseClip}/>
    </section>
  </main>
}
