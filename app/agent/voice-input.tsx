'use client'

import { useEffect, useRef, useState } from 'react'
import { VideoIcon } from '../video/video-media'

type SpeechResult = { isFinal:boolean; 0:{transcript:string} }
type Recognition = {
  lang:string
  continuous:boolean
  interimResults:boolean
  onresult:((event:{resultIndex:number; results:ArrayLike<SpeechResult>})=>void)|null
  onerror:((event:{error:string})=>void)|null
  onend:(()=>void)|null
  start:()=>void
  stop:()=>void
  abort:()=>void
}
type SpeechWindow = Window & {
  SpeechRecognition?:new()=>Recognition
  webkitSpeechRecognition?:new()=>Recognition
}

export function VoiceInput({append,compact=false}:{append:(text:string)=>void;compact?:boolean}) {
  const session = useRef<Recognition|null>(null)
  const [listening,setListening] = useState(false)
  const [notice,setNotice] = useState('')
  useEffect(()=>()=>{const current=session.current; session.current=null; current?.abort()},[])

  function toggle() {
    if (session.current) { session.current.stop(); return }
    const api=window as SpeechWindow
    const Recognizer=api.SpeechRecognition ?? api.webkitSpeechRecognition
    if (!Recognizer) { setNotice('Voice input is unavailable in this browser.'); return }
    const current=new Recognizer()
    current.lang=navigator.language
    current.continuous=!compact
    current.interimResults=false
    current.onresult=event=>{
      if (session.current!==current) return
      const text=Array.from(event.results).slice(event.resultIndex)
        .filter(result=>result.isFinal).map(result=>result[0].transcript.trim()).filter(Boolean).join(' ')
      if (text) append(text)
    }
    current.onerror=({error})=>{
      if (session.current!==current) return
      const messages:Record<string,string>={
        'not-allowed':'Allow microphone access in your browser to dictate.',
        'service-not-allowed':'Voice input is blocked by your browser.',
        'audio-capture':'No microphone is available.',
        'no-speech':'No speech detected. Try again.',
        'aborted':''
      }
      setNotice(messages[error] ?? 'Voice input could not transcribe. Try again.')
    }
    current.onend=()=>{
      if (session.current!==current) return
      session.current=null
      setListening(false)
    }
    session.current=current
    setNotice('')
    try { current.start(); setListening(true) }
    catch { session.current=null; setNotice('Could not start voice input. Check microphone access.') }
  }
  const label=listening?'Stop dictation':compact?'Dictate':'Voice input'
  return <>
    <button className={compact?'pg-send pg-dictate':'regie-voice'} type="button" aria-label={label}
      aria-pressed={listening} title={label} onClick={toggle}>
      {compact?<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        {listening?<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>:<>
          <rect x="9" y="2.5" width="6" height="12" rx="3"/>
          <path d="M5.5 10.5v1a6.5 6.5 0 0 0 13 0v-1M12 18v3.5m-3 0h6"/>
        </>}
      </svg>:<VideoIcon name="audio"/>}
    </button>
    {notice && <small className="regie-voice-notice" role="status">{notice}</small>}
  </>
}
