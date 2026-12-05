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

export function VoiceInput({append}:{append:(text:string)=>void}) {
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
    current.continuous=true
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
  return <>
    <button className="regie-voice" type="button" aria-label={listening?'Stop dictation':'Voice input'}
      aria-pressed={listening} title={listening?'Stop dictation':'Voice input'} onClick={toggle}>
      <VideoIcon name="audio"/>
    </button>
    {notice && <small className="regie-voice-notice" role="status">{notice}</small>}
  </>
}
