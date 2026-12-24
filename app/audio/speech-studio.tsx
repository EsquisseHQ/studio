'use client'
import { useCopy } from '../i18n'
import { useStudioProvider } from '../studio-provider'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import { speechDefaults, speechSettings, type SpeechSettings } from '../../lib/speech'
import { VideoIcon } from '../video/video-media'
import { authClient } from '../../lib/auth-client'
import { speechModels, type SpeechModel } from '../../lib/speech-catalog'
import { ModelPicker, SpeechMedia, validMedia } from './speech-pickers'
import { SpeechHistory } from './speech-history'
import { measureAudio, samples, savedTakes, saveTake, modeNames, type AudioMode, type AudioJob, type Take } from './speech-takes'
import {AudioTools} from './audio-tools'
import '../gallery-controls.css'
import './speech.css'
import './voice-change.css'
import './audio-tools.css'

const settingsKey='esquisse:speech-model-settings'

function mediaData(file:File):Promise<string> {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(String(reader.result))
    reader.onerror=()=>reject(Error('Could not read the reference.'))
    reader.readAsDataURL(file)
  })
}

function Choice({label,value,choices,change}: {label:string;value:string;choices:readonly string[];change:(value:string)=>void}) {
  const id=useId()
  const panel=useRef<HTMLDivElement>(null)
  return <div className="sp-choice"><button type="button" popoverTarget={id} aria-label={label+': '+value}>
    <small>{label}</small><strong>{value}</strong><VideoIcon name="arrow"/></button>
    <div popover="auto" ref={panel} id={id} className="sp-choices" role="group" aria-label={'Choose '+label.toLowerCase()}>
      {choices.map(option => <button key={option} type="button" aria-pressed={option===value} onClick={() => {
        change(option);panel.current?.hidePopover()
      }}>{option}</button>)}
    </div></div>
}

type StudioProps={mode:AudioMode;model?:string}
export function SpeechStudio({mode,model}:StudioProps) {
  const ui=useCopy()
  const {data,isPending,error} = authClient.useSession()
  if (isPending) return <main aria-label={ui("Speech studio")} aria-busy="true"/>
  if (error && error.status !== 503) return <main role="alert">{ui("Could not load your session.")}</main>
  const owner = data?.user.id ?? null
  return <SpeechWorkspace key={owner ?? 'guest'} owner={owner} mode={mode} model={model}/>
}

function SpeechWorkspace({owner,mode,model}:StudioProps&{owner:string | null}) {
  const ui=useCopy()
  const router=useRouter()
  const [restore,setRestore]=useState<AudioJob>()
  const [settings,setSettings]=useState<SpeechSettings>(speechDefaults)
  const [remember,setRemember]=useState(false)
  const [script,setScript]=useState('')
  const [notes,setNotes]=useState('')
  const [files,setFiles]=useState<File[]>([])
  const [batch,setBatch]=useState(1)
  const provider=useStudioProvider('audio',batch,{model:speechModels[settings.model].name})
  const [takes,setTakes]=useState<Take[]>(samples)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [storageError,setStorageError]=useState('')
  const [latest,setLatest]=useState('')
  const [ready,setReady]=useState(false)
  const textBox=useRef<HTMLTextAreaElement>(null)
  const pending=useRef<AbortController|null>(null)
  useEffect(() => {
    let active=true
    const script=new URLSearchParams(location.hash.slice(1)).get('canvasScript')
    if(script)setScript(script.slice(0,2000))
    try {
      const saved=speechSettings.safeParse(JSON.parse(localStorage.getItem(settingsKey)??'null'))
      if (saved.success) {provider.models.pick();setSettings(saved.data);setRemember(true)}
    } catch { /* Settings are optional. */ }
    savedTakes(owner).then(rows => {
      if (!active) return
      const existing=new Map(rows.map(take => [take.id,take]))
      setTakes([...rows.filter(take => take.date).sort((a,b) => b.date!.localeCompare(a.date!)),...samples.map(sample => existing.get(sample.id)??sample)])
    }).catch(() => {if (active) setStorageError('Browser storage is unavailable. Takes will last for this session.')})
      .finally(() => {if (active) setReady(true)})
    return () => {active=false;pending.current?.abort()}
  },[])
  useEffect(()=>{
    if(model&&Object.hasOwn(speechModels,model))changeModel(model as SpeechModel)
  },[model])
  useEffect(() => {
    if (!ready) return
    try { if (remember) localStorage.setItem(settingsKey,JSON.stringify(settings));else localStorage.removeItem(settingsKey) } catch { /* Optional. */ }
  },[settings,remember,ready])
  function update<K extends keyof SpeechSettings>(key:K,value:SpeechSettings[K]) {setSettings(previous => ({...previous,[key]:value}))}
  function save(take:Take) {
    setTakes(current => current.some(row => row.id===take.id) ? current.map(row => row.id===take.id?take:row) : [take,...current])
    saveTake(take,owner).catch(() => setStorageError('Browser storage is full or unavailable. Download this take to keep it.'))
  }
  const family=speechModels[settings.model].family
  const seed=family==='Seed'
  const fixedOutput=family==='ElevenLabs' || family==='Qwen'
  function addFiles(incoming:File[]) {
    if (!seed) {setMessage('Choose Seed Audio to use media references.');return}
    const next=[...files,...incoming]
    const images=next.filter(file=>file.type.startsWith('image/')).length
    if(incoming.some(f=>!validMedia(f))) {setMessage('Choose MP3, WAV, PNG, JPEG or WebP files up to 10 MB.');return}
    if(next.length+settings.voiceIds.length>3 || (images>0 && next.length+settings.voiceIds.length>1)) {
      setMessage('Choose one image or up to three voices and audio clips.');return
    }
    setFiles(next);setMessage('')
  }
  function selectVoice(id:string) {
    if (settings.voiceIds.includes(id)) update('voiceIds',settings.voiceIds.filter(key=>key!==id))
    else if(files.some(f=>f.type.startsWith('image/'))) {setMessage('Remove the image to attach a voice.');return}
    else if(files.length+settings.voiceIds.length<3) update('voiceIds',[...settings.voiceIds,id])
    setMessage('')
  }
  function changeModel(model:SpeechModel) {
    provider.models.pick()
    const next=speechModels[model].family
    setSettings(previous=>({...previous,model,
      voiceIds:next==='Seed'?previous.voiceIds:next==='ElevenLabs'?previous.voiceIds.slice(0,1):[],
      format:next==='Seed'?previous.format:'mp3',
      sampleRate:next==='ElevenLabs'?44100:next==='Qwen'?24000:next==='MiniMax' && previous.sampleRate===48000?44100:previous.sampleRate}))
    if(next!=='Seed') setFiles([])
    setMessage('')
  }
  async function generate() {
    if(provider.preview)return
    if (!script.trim() || pending.current) return
    const controller=new AbortController()
    pending.current=controller;setBusy(true);setMessage('')
    try {
      const references=await Promise.all(files.map(mediaData))
      for (let i=0;i<batch;i++) {
        const response=await fetch('/api/speech',{method:'POST',headers:{'Content-Type':'application/json','X-Esquisse-Client':'studio'},
          body:JSON.stringify({...settings,script:script.trim(),notes:notes.trim(),references,take:i}),signal:controller.signal})
        if (!response.ok) throw new Error((await response.json()).error ?? 'Generation failed. Please try again.')
        const audio=await response.blob()
        const waveform=await measureAudio(audio)
        if (controller.signal.aborted) return
        const id=crypto.randomUUID()
        save({id,date:new Date().toISOString(),script:script.trim(),notes,references:[...files],settings:{...settings},audio,...waveform})
        setLatest(id)
      }
    } catch (error) {if (!controller.signal.aborted) setMessage(error instanceof Error ? error.message : 'Generation failed.')}
    finally {pending.current=null;if (!controller.signal.aborted) setBusy(false)}
  }
  function reuse(take:Take) {
    if(take.job){
      setRestore({...take.job})
      if(mode!==take.job.mode)router.push('/audio?mode='+take.job.mode)
      return
    }
    if(mode!=='speech'||model)router.push('/audio?mode=speech')
    provider.models.pick();setSettings(take.settings.model?take.settings:speechDefaults);setScript(take.date ? take.script : '');setNotes(take.notes);setFiles(take.references);textBox.current?.focus()
  }
  const [width,resize]=useState(394)
  const clamp=(w:number)=>resize(Math.min(520,Math.max(320,w)))
  return <main className="sp-studio" data-mode={mode} style={{'--audio-width':width+'px'} as React.CSSProperties}>
    <form className="sp-form" aria-label={mode==='speech'?ui("Create speech"):modeNames[mode]} onSubmit={event => {event.preventDefault();if(mode==='speech')void generate()}}>
      <header>{Object.entries(modeNames).map(([id,label])=>
        id===mode?<h1 key={id}>{label}</h1>:<Link key={id} href={'/audio?mode='+id}>{label}</Link>
      )}</header>
      <span className="hf-resize" tabIndex={0} role="separator" aria-label={ui("Resize audio panel")} aria-orientation="vertical" aria-valuenow={width} aria-valuemin={320} aria-valuemax={520}
        onDoubleClick={()=>resize(394)} onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))clamp(e.clientX-e.currentTarget.parentElement!.getBoundingClientRect().left)}}
        onKeyDown={e=>{if(['ArrowLeft','ArrowRight','Enter'].includes(e.key)){e.preventDefault();clamp(e.key==='Enter'?394:width+(e.key==='ArrowRight'?12:-12))}}}/>
      <AudioTools owner={owner} storageError={storageError} mode={mode} takes={takes} restore={restore} save={take=>{save(take);setLatest(take.id)}}/>
      {mode==='speech'&&<>
      <div className="sp-fields">
        <SpeechMedia model={settings.model} files={files} voiceIds={settings.voiceIds} takes={takes} add={addFiles} remove={i=>setFiles(files.filter((_,index)=>index!==i))} select={selectVoice}/>
        <label className="sp-text sp-script"><span>{ui("Script")}</span><textarea ref={textBox} value={script} maxLength={2000} onChange={e => setScript(e.target.value)} placeholder={ui("Write exactly what the voice will read out loud.")} rows={4}/></label>
        <ModelPicker routing={provider.models} model={settings.model} change={id=>{
          changeModel(id)
          if(model&&model!==id)router.replace('/audio?mode=speech',{scroll:false})
        }}/>
        <div className="sp-batch"><strong>{ui("Batch size")}</strong><button type="button" aria-label={ui("Fewer takes")} disabled={batch===1} onClick={() => setBatch(batch-1)}>−</button><b>{batch}<small>/4</small></b><button type="button" aria-label={ui("More takes")} disabled={batch===4} onClick={() => setBatch(batch+1)}>+</button></div>
        {family!=='MiniMax' && <label className="sp-text sp-notes"><span>{ui("Voice details")} <small>{ui("Optional")}</small></span><textarea rows={2} placeholder={ui("Describe the accent, tone and delivery…")} maxLength={800} value={notes} onChange={e => setNotes(e.target.value)}/></label>}
        <details className="sp-advanced"><summary><VideoIcon name="filter"/>{ui("Advanced settings")}<VideoIcon name="arrow"/></summary><div>
          <small>{ui("Audio settings")}</small><label className="sp-slider">{ui("Expression intensity")} <b>{settings.expression}</b><input type="range" min="0" max="10" value={settings.expression} onChange={e => update('expression',+e.target.value)}/></label>
          <label className="sp-slider sp-mood">{ui("Mood")} <b>{['Angry','Tense','Neutral','Upbeat','Happy'][settings.mood+2]}</b><input type="range" min="-2" max="2" value={settings.mood} onChange={e => update('mood',+e.target.value)}/><span><i>{ui("Angry")}</i><i>{ui("Neutral")}</i><i>{ui("Happy")}</i></span></label>
          {!fixedOutput && <div className="sp-trio"><Choice label="Speed" value={settings.speed+'×'} choices={['0.7×','0.85×','1×','1.15×','1.4×']} change={v => update('speed',parseFloat(v))}/>
            <Choice label="Pitch" value={String(settings.pitch)} choices={['-6','-3','0','3','6']} change={v => update('pitch',+v)}/>
            <Choice label="Volume" value={settings.volume+'%'} choices={['25%','50%','75%','100%']} change={v => update('volume',parseInt(v))}/></div>}
          <div className="sp-output"><Choice label="Output format" value={settings.format.toUpperCase()} choices={seed?['WAV','MP3']:['MP3']} change={v => update('format',v==='WAV'?'wav':'mp3')}/>
            <Choice label="Sample rate" value={settings.sampleRate/1000+' kHz'} choices={fixedOutput?[settings.sampleRate/1000+' kHz']:family==='MiniMax'?['24 kHz','44.1 kHz']:['24 kHz','44.1 kHz','48 kHz']} change={v => update('sampleRate',Math.round(parseFloat(v)*1000) as SpeechSettings['sampleRate'])}/></div>
          <label className="sp-remember">{ui("Save settings")}<input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}/></label>
        </div></details>
      </div>
      <footer>{(message||storageError) && <p role="status">{message||storageError}</p>}
        {provider.picker({busy})}
        {provider.preview ? provider.simulate('speech-simulation',{blocked:!ready||!script.trim()||busy}) : <button disabled={!ready || !script.trim() || busy}><VideoIcon name="audio"/>{busy?ui("Generating…"):ui("Generate")}</button>}</footer>
      </>}
    </form>
    <SpeechHistory key={mode+latest} mode={mode} takes={takes} change={save} reuse={reuse}/>
  </main>
}
