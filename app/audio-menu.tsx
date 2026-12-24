import { useCopy } from './i18n'
import Link from 'next/link'
import {useState} from 'react'
import {modelIds,speechModels,type SpeechModel} from '../lib/speech-catalog'
import {SoundMark} from './audio/marks'

const featured:SpeechModel[]=['seed-audio-1.0','eleven-v4','qwen-tts','minimax-hd','seed-speech']
const models=[...featured,...modelIds.filter(id=>!featured.includes(id))]
const features=[['Translate','/audio?mode=translate'],['SFX','/audio?mode=sfx'],['Music','/audio?mode=music']] as const

const bars = [16, 32, 55, 38, 74, 52, 90, 67, 34, 53, 82, 98, 62, 40, 64, 42, 24, 38, 18]

function Waveform() {
  return <span className="audio-wave">{bars.map((height, i) =>
    <i key={i} style={{height:height + '%'}} />)}</span>
}

export function AudioMenu() {
  const ui=useCopy()
  const [expanded,expand]=useState(false)
  return <>
    <div className="image-modes audio-modes">
      <Link href="/audio?mode=speech">
        <span className="audio-card-art speech-art" aria-hidden="true"><i /><i /><Waveform /></span>
        <strong>{ui("Text to Speech")}</strong>
      </Link>
      <Link href="/audio?mode=voice">
        <span className="audio-card-art voice-art" aria-hidden="true"><span className="voice-disc" /><Waveform /><span className="voice-disc" /></span>
        <strong>{ui("Voice Change")}</strong>
      </Link>
    </div>
    <div className="video-menu-columns audio-columns">
      <section aria-labelledby="audio-features-title">
        <h2 id="audio-features-title">{ui("Features")}</h2>
        <ul>{features.map(([name,href])=><li key={name}><Link href={href}><SoundMark name={name}/><span>{ui(name)}</span></Link></li>)}</ul>
      </section>
      <section aria-labelledby="audio-models-title">
        <h2 id="audio-models-title">{ui("Models")}</h2>
        <ul id="audio-models">{(expanded?models:featured).map(id=><li key={id}>
          <Link href={'/audio?mode=speech&model='+id}><SoundMark name={speechModels[id].family}/><span>{speechModels[id].name}</span></Link>
        </li>)}</ul>
        {models.length>featured.length&&<button type="button" className="video-more" aria-controls="audio-models" aria-expanded={expanded} onClick={()=>expand(!expanded)}>
          {expanded?ui("Less"):ui("More")}<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
        </button>}
      </section>
    </div>
  </>
}
