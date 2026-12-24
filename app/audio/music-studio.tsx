'use client'
import { useCopy } from '../i18n'
import { useStudioProvider } from '../studio-provider'

import {useEffect,useRef,useState} from 'react'
import {authClient} from '../../lib/auth-client'
import {defaultMusic,musicDraft,musicModels,type MusicDraft} from '../../lib/music'
import {speechDefaults} from '../../lib/speech'
import {AudioIcon,SoundMark} from './marks'
import {AudioSelect} from './translate-controls'
import {measureAudio,savedTakes,saveTake,type Take} from './speech-takes'
import {SpeechHistory} from './speech-history'
import {MusicSamples} from './music-samples'
import '../gallery-controls.css'
import './speech.css'
import './voice-change.css'
import './audio-tools.css'
import './music.css'

const models=[
  {name:musicModels[0],icon:<SoundMark name="ElevenLabs"/>,detail:'Choose the exact length of your track'},
  {name:musicModels[1],icon:<SoundMark name="MiniMax"/>,detail:'Write lyrics or let the model create them'}
]
const clock=(s:number)=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')

export function MusicStudio() {
  const ui=useCopy()
  const {data,isPending,error}=authClient.useSession()
  if(isPending)return <main aria-label={ui("Music studio")} aria-busy="true"/>
  if(error&&error.status!==503)return <main role="alert">{ui("Could not load your session.")}</main>
  const owner=data?.user.id??null
  return <Composer key={owner} owner={owner}/>
}

function Composer({owner}:{owner:string|null}) {
  const ui=useCopy()
  const key='esquisse:music-draft.'+(owner??'guest')
  const [draft,setDraft]=useState(defaultMusic)
  const [batch,setBatch]=useState(1)
  const provider=useStudioProvider('audio',batch,{model:draft.model,operation:'music'})
  const [takes,setTakes]=useState<Take[]>([])
  const [ready,setReady]=useState(false)
  const [progress,setProgress]=useState('')
  const [warning,warn]=useState('')
  const [storageError,setStorageError]=useState('')
  const [latest,setLatest]=useState('')
  const textBox=useRef<HTMLTextAreaElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const pending=useRef<AbortController|null>(null)
  const {prompt,model,lyrics,instrumental,seconds}=draft
  const timed=model===musicModels[0]
  const valid=prompt.trim().length>=(timed?1:10)
  useEffect(()=>{
    let active=true
    try {
      const saved=musicDraft.safeParse(JSON.parse(sessionStorage.getItem(key)??'null'))
      if(saved.success)setDraft(saved.data)
    }catch{ /* Browser storage is optional. */ }
    const prompt=new URLSearchParams(location.hash.slice(1)).get('prompt')
    if(prompt)setDraft(draft=>({...draft,prompt:prompt.slice(0,2000)}))
    savedTakes(owner,'music').then(rows=>{
      if(active)setTakes(rows.sort((a,b)=>(b.date??'').localeCompare(a.date??'')))
    }).catch(()=>{if(active)setStorageError('Local history unavailable. Download your tracks to keep them.')})
      .finally(()=>{if(active)setReady(true)})
    return ()=>{active=false;pending.current?.abort()}
  },[key,owner])
  useEffect(()=>{
    if(ready)try{sessionStorage.setItem(key,JSON.stringify(draft))}catch{ /* Private browsing. */ }
  },[ready,key,draft])
  function update(patch:Partial<MusicDraft>){
    setDraft(current=>({...current,...patch}))
    warn('')
  }
  function reuse(next:MusicDraft){
    update(next)
    setBatch(1)
    textBox.current?.focus()
  }
  function save(take:Take){
    setTakes(rows=>rows.some(t=>t.id===take.id)?rows.map(t=>t.id===take.id?take:t):[take,...rows])
    saveTake(take,owner).catch(()=>setStorageError('Could not save this track locally. Download it to keep a copy.'))
  }
  async function generate(){
    if(provider.preview)return
    if(!valid||pending.current)return
    const controller=new AbortController()
    pending.current=controller
    const {signal}=controller
    const music={...draft,prompt:prompt.trim(),lyrics:timed||instrumental?'':lyrics.trim()}
    warn('')
    try{
      for(let i=1;i<=batch;i++){
        setProgress(batch===1?'Generating…':'Generating '+i+' of '+batch+'…')
        const response=await fetch('/api/speech',{method:'POST',signal,
          headers:{'Content-Type':'application/json','X-Esquisse-Client':'studio'},
          body:JSON.stringify({...music,mode:'music',confirm:'fal'})})
        if(!response.ok)throw Error((await response.json()).error||'Could not generate the track.')
        const audio=await response.blob()
        if(!audio.size||!audio.type.startsWith('audio/'))throw Error('Missing audio. Check fal history before retrying.')
        const waveform=await measureAudio(audio).catch(()=>({duration:0,peaks:[]}))
        if(signal.aborted)return
        const id=crypto.randomUUID()
        save({id,date:new Date().toISOString(),music,script:music.prompt,notes:'',references:[],
          settings:{...speechDefaults,format:audio.type.includes('wav')?'wav':'mp3'},audio,...waveform})
        setLatest(id)
      }
    }catch(error){
      if(!signal.aborted)warn(error instanceof Error?error.message:'Check fal history before retrying.')
    }finally{pending.current=null;if(!signal.aborted)setProgress('')}
  }
  return <main className="sp-studio music-studio" data-mode="music">
    <form className="sp-form" aria-label={ui("Create music")} onSubmit={e=>{
      e.preventDefault()
      if(!provider.preview&&ready&&valid&&!pending.current)dialog.current?.showModal()
    }}>
      <header><h1><AudioIcon name="Music"/>{ui("Music")}</h1></header>
      <div className="sp-fields">
        <div className="music-mode" role="group" aria-label={ui("Track type")}>
          <button type="button" aria-pressed={instrumental} onClick={()=>update({instrumental:true})}><AudioIcon name="Music"/>{ui("Instrumental")}</button>
          <button type="button" aria-pressed={!instrumental} onClick={()=>update({instrumental:false})}><AudioIcon name="mic"/>{ui("Vocals")}</button>
        </div>
        <div className="sp-text music-prompt">
          <span><label htmlFor="music-prompt">{ui("Track description")}</label><small>{prompt.length} / 2000</small></span>
          <textarea id="music-prompt" ref={textBox} maxLength={2000} rows={4} value={prompt}
            placeholder={ui("Describe the mood, instruments and tempo…")} onChange={e=>update({prompt:e.target.value})}/>
          <div className="music-tags">{['Lo-fi','House','Jazz','Ambient','Pop','Cinematic'].map(tag=>{
            const parts=prompt.split(',').map(p=>p.trim()).filter(Boolean)
            const active=parts.includes(tag)
            const next=(active?parts.filter(p=>p!==tag):[...parts,tag]).join(', ')
            return <button key={tag} type="button" aria-pressed={active} disabled={next.length>2000} onClick={()=>{
              update({prompt:next});textBox.current?.focus()
            }}>{tag}</button>
          })}</div>
        </div>
        <AudioSelect label="Model" rows={models} value={model} change={name=>update({model:name===musicModels[0]?musicModels[0]:musicModels[1]})}/>
        {timed?<div className="music-duration">
          <div><label htmlFor="music-duration">{ui("Duration")}</label><output htmlFor="music-duration">{clock(seconds)}</output></div>
          <input id="music-duration" type="range" min={3} max={600} value={seconds} aria-valuetext={seconds+' seconds'} onChange={e=>update({seconds:e.target.valueAsNumber})}/>
          <div>{[15,30,60,120,180].map(n=><button type="button" key={n} aria-pressed={seconds===n} onClick={()=>update({seconds:n})}>{n<60?n+'s':n/60+'m'}</button>)}</div>
        </div>:!instrumental&&<label className="sp-text">
          <span>{ui("Lyrics")} <small>{ui("Optional")}</small></span>
          <textarea rows={5} value={lyrics} maxLength={3500} placeholder={ui("Write your lyrics or leave blank for automatic lyrics…")} onChange={e=>update({lyrics:e.target.value})}/>
        </label>}
        <div className="sp-batch"><strong>{ui("Batch size")}</strong>
          <button type="button" aria-label={ui("Fewer tracks")} disabled={batch===1} onClick={()=>setBatch(batch-1)}>−</button>
          <span>{batch}<small> / 4</small></span>
          <button type="button" aria-label={ui("More tracks")} disabled={batch===4} onClick={()=>setBatch(batch+1)}>+</button>
        </div>
        {!timed&&<small>{ui("MiniMax sets the track length automatically. Use at least 10 characters in your description.")}</small>}
      </div>
      <footer>
        {(warning||storageError)&&<p role="alert">{warning||storageError}</p>}
        {provider.picker({busy:!!progress,price:'via fal'})}
        {provider.preview ? provider.simulate('music-simulation',{blocked:!ready||!valid||!!progress}) : <button disabled={!ready||!valid||!!progress}><AudioIcon name="generate"/>{progress||ui('Generate')}</button>}
      </footer>
    </form>
    <dialog ref={dialog} className="sp-review" aria-label={ui("Review music generation")}>
      <h2>{ui("Generate")} {batch===1?'a track':batch+' tracks'}?</h2>
      <p>{model} · {instrumental?ui("Instrumental"):ui("Vocals")} · {timed?clock(seconds):ui("Automatic length")}</p>
      <p>{ui("Your description")}{!timed&&!instrumental&&lyrics.trim()?' and lyrics':''} {ui("will be sent to fal. Each track is billed separately to the connected account.")}</p>
      <div><button onClick={()=>dialog.current?.close()}>{ui("Cancel")}</button>
        <button disabled={!!progress} onClick={()=>{dialog.current?.close();void generate()}}>{ui("Send paid")} {batch===1?'request':'requests'}</button></div>
    </dialog>
    <SpeechHistory key={latest} mode="music" takes={takes} change={save} reuse={take=>{if(take.music)reuse(take.music)}}>
      <MusicSamples choose={text=>{update({prompt:text});textBox.current?.focus()}}/>
    </SpeechHistory>
  </main>
}
