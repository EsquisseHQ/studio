'use client'
import { useCopy } from '../i18n'

import { useEffect, useRef, useState } from 'react'

export function SpeechPreview() {
  const ui=useCopy()
  const [text, setText] = useState('')
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [voiceId, setVoiceId] = useState('')
  const [message, setMessage] = useState('')
  const [speaking, setSpeaking] = useState(false)
  useEffect(() => {
    const synth = window.speechSynthesis
    if (!synth) return
    const refresh = () => setVoices(synth.getVoices().filter(voice => voice.localService))
    refresh()
    synth.addEventListener('voiceschanged', refresh)
    return () => { synth.removeEventListener('voiceschanged', refresh); synth.cancel() }
  }, [])
  const voice = voices.find(item => item.voiceURI === voiceId) || voices[0]
  function play() {
    if (!voice || !text.trim()) return
    const speech = new SpeechSynthesisUtterance(text.trim())
    speech.voice = voice
    speech.lang = voice.lang
    speech.onend = () => setSpeaking(false)
    speech.onerror = event => {
      setSpeaking(false)
      if (!['interrupted','canceled'].includes(event.error)) setMessage('Playback failed. Try another voice.')
    }
    setMessage('')
    setSpeaking(true)
    window.speechSynthesis.speak(speech)
  }
  return <section className="screen audio-preview">
    <label>{ui("Script")}<textarea rows={4} value={text} onChange={e => setText(e.target.value)} placeholder={ui("Write something to hear it aloud…")} /></label>
    <label>{ui("Device voice")}<select disabled={!voice} value={voice?.voiceURI || ''} onChange={e => setVoiceId(e.target.value)}>
      {!voice && <option value="">{ui("No device voice available")}</option>}
      {voices.map(item => <option value={item.voiceURI} key={item.voiceURI}>{item.name} · {item.lang}</option>)}
    </select></label>
    {speaking ? <button className="primary-light" onClick={() => { window.speechSynthesis.cancel(); setSpeaking(false) }}>{ui("Stop playback")}</button> :
      <button className="primary-light" disabled={!voice || !text.trim()} onClick={play}>{ui("Read aloud")}</button>}
    {message && <p role="status">{message}</p>}
  </section>
}

export function VoicePreview() {
  const ui=useCopy()
  const [url, setUrl] = useState('')
  const [rate, setRate] = useState(1)
  const [error, setError] = useState(false)
  const audio = useRef<HTMLAudioElement>(null)
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  useEffect(() => {
    const player = audio.current
    if (!player) return
    player.preservesPitch = false
    player.defaultPlaybackRate = rate
    player.playbackRate = rate
  }, [rate, url])
  return <section className="screen audio-preview">
    <label>{ui("Voice recording")}<input type="file" accept="audio/*" onChange={e => {
      const file = e.target.files?.[0]
      if (file) { setError(false); setUrl(URL.createObjectURL(file)) }
    }} /></label>
    <label>{ui("Pitch and speed ·")} {rate.toFixed(2)}×<input type="range" min=".5" max="2" step=".05" value={rate} onChange={e => setRate(Number(e.target.value))} /></label>
    {url && <audio ref={audio} src={url} controls onError={() => setError(true)} />}
    {error && <p role="alert">{ui("This recording could not be played. Try a WAV or MP3 file.")}</p>}
  </section>
}
