'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { speechDefaults, speechSettings, type SpeechSettings } from '../../lib/speech'
import { VideoIcon } from '../video/video-media'
import { speechModels, type SpeechModel } from '../../lib/speech-catalog'
import { ModelPicker, SpeechMedia, validMedia } from './speech-pickers'
import { SpeechHistory } from './speech-history'
import { measureAudio, samples, savedTakes, saveTake, type Take } from './speech-takes'
import '../gallery-controls.css'
import './speech.css'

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

export function SpeechStudio() {
  const [settings,setSettings]=useState<SpeechSettings>(speechDefaults)
  const [remember,setRemember]=useState(false)
  const [script,setScript]=useState('')
  const [notes,setNotes]=useState('')
  const [files,setFiles]=useState<File[]>([])
  const [batch,setBatch]=useState(1)
  const [takes,setTakes]=useState<Take[]>(samples)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [latest,setLatest]=useState('')
  const [ready,setReady]=useState(false)
  const textBox=useRef<HTMLTextAreaElement>(null)
  const pending=useRef<AbortController|null>(null)
  useEffect(() => {
    let active=true
    try {
      const saved=speechSettings.safeParse(JSON.parse(localStorage.getItem(settingsKey)??'null'))
      if (saved.success) {setSettings(saved.data);setRemember(true)}
    } catch { /* Settings are optional. */ }
    savedTakes().then(rows => {
      if (!active) return
      const existing=new Map(rows.map(take => [take.id,take]))
      setTakes([...rows.filter(take => take.date).sort((a,b) => b.date!.localeCompare(a.date!)),...samples.map(sample => existing.get(sample.id)??sample)])
    }).catch(() => {if (active) setMessage('Browser storage is unavailable. Takes will last for this session.')})
      .finally(() => {if (active) setReady(true)})
    return () => {active=false;pending.current?.abort()}
  },[])
  useEffect(() => {
    if (!ready) return
    try { if (remember) localStorage.setItem(settingsKey,JSON.stringify(settings));else localStorage.removeItem(settingsKey) } catch { /* Optional. */ }
  },[settings,remember,ready])
  function update<K extends keyof SpeechSettings>(key:K,value:SpeechSettings[K]) {setSettings(previous => ({...previous,[key]:value}))}
  function save(take:Take) {
    setTakes(current => current.some(row => row.id===take.id) ? current.map(row => row.id===take.id?take:row) : [take,...current])
    saveTake(take).catch(() => setMessage('Browser storage is full or unavailable. Download this take to keep it.'))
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
    const next=speechModels[model].family
    setSettings(previous=>({...previous,model,
      voiceIds:next==='Seed'?previous.voiceIds:next==='ElevenLabs'?previous.voiceIds.slice(0,1):[],
      format:next==='Seed'?previous.format:'mp3',
      sampleRate:next==='ElevenLabs'?44100:next==='Qwen'?24000:next==='MiniMax' && previous.sampleRate===48000?44100:previous.sampleRate}))
    if(next!=='Seed') setFiles([])
    setMessage('')
  }
  async function generate() {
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
    setSettings(take.settings.model?take.settings:speechDefaults);setScript(take.date ? take.script : '');setNotes(take.notes);setFiles(take.references);textBox.current?.focus()
  }
  return <main className="sp-studio">
    <form className="sp-form" aria-label="Create speech" onSubmit={event => {event.preventDefault();void generate()}}>
      <header><h1>Text to Speech</h1><a href="/audio?mode=voice">Voice Change</a><span title="Coming soon" aria-disabled="true">Translate</span></header>
      <div className="sp-fields">
        <SpeechMedia model={settings.model} files={files} voiceIds={settings.voiceIds} takes={takes} add={addFiles} remove={i=>setFiles(files.filter((_,index)=>index!==i))} select={selectVoice}/>
        <label className="sp-text sp-script"><span>Script</span><textarea ref={textBox} value={script} maxLength={2000} onChange={e => setScript(e.target.value)} placeholder="Write exactly what the voice will read out loud." rows={4}/></label>
        <ModelPicker model={settings.model} change={changeModel}/>
        <div className="sp-batch"><strong>Batch size</strong><button type="button" aria-label="Fewer takes" disabled={batch===1} onClick={() => setBatch(batch-1)}>−</button><b>{batch}<small>/4</small></b><button type="button" aria-label="More takes" disabled={batch===4} onClick={() => setBatch(batch+1)}>+</button></div>
        {family!=='MiniMax' && <label className="sp-text sp-notes"><span>Voice details <small>Optional</small></span><textarea rows={2} placeholder="Describe the accent, tone and delivery…" maxLength={800} value={notes} onChange={e => setNotes(e.target.value)}/></label>}
        <details className="sp-advanced"><summary><VideoIcon name="filter"/>Advanced settings<VideoIcon name="arrow"/></summary><div>
          <small>Audio settings</small><label className="sp-slider">Expression intensity <b>{settings.expression}</b><input type="range" min="0" max="10" value={settings.expression} onChange={e => update('expression',+e.target.value)}/></label>
          <label className="sp-slider sp-mood">Mood <b>{['Angry','Tense','Neutral','Upbeat','Happy'][settings.mood+2]}</b><input type="range" min="-2" max="2" value={settings.mood} onChange={e => update('mood',+e.target.value)}/><span><i>Angry</i><i>Neutral</i><i>Happy</i></span></label>
          {!fixedOutput && <div className="sp-trio"><Choice label="Speed" value={settings.speed+'×'} choices={['0.7×','0.85×','1×','1.15×','1.4×']} change={v => update('speed',parseFloat(v))}/>
            <Choice label="Pitch" value={String(settings.pitch)} choices={['-6','-3','0','3','6']} change={v => update('pitch',+v)}/>
            <Choice label="Volume" value={settings.volume+'%'} choices={['25%','50%','75%','100%']} change={v => update('volume',parseInt(v))}/></div>}
          <div className="sp-output"><Choice label="Output format" value={settings.format.toUpperCase()} choices={seed?['WAV','MP3']:['MP3']} change={v => update('format',v==='WAV'?'wav':'mp3')}/>
            <Choice label="Sample rate" value={settings.sampleRate/1000+' kHz'} choices={fixedOutput?[settings.sampleRate/1000+' kHz']:family==='MiniMax'?['24 kHz','44.1 kHz']:['24 kHz','44.1 kHz','48 kHz']} change={v => update('sampleRate',Math.round(parseFloat(v)*1000) as SpeechSettings['sampleRate'])}/></div>
          <label className="sp-remember">Save settings<input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}/></label>
        </div></details>
      </div>
      <footer>{message && <p role="status">{message}</p>}<button disabled={!ready || !script.trim() || busy}><VideoIcon name="audio"/>{busy?'Generating…':'Generate'}</button></footer>
    </form>
    <SpeechHistory key={latest} takes={takes} change={save} reuse={reuse}/>
  </main>
}
