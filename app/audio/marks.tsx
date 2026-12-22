import {speechModels,type SpeechModel} from '../../lib/speech-catalog'

// Each mark has a 24 px outline and a second ink for the sound or movement.
const glyphs={
  voice:['M13 21H4.4a1.4 1.4 0 0 1-1.3-1.8C4 16.4 6.3 15 9.5 15c2.4 0 4.2.8 5.3 2.2M13.5 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z','M16.5 8.5v4m3-7v10M22 9v3'],
  Translate:['M13 3H5a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h.5v3L9 15h1.5M7 6.5 4.8 12m2.2-5.5L9.2 12m-3.6-1.6h2.8','M13 8h6a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-.5v2.5L15 19h-1.5M13 12h6m-3-1.5V12m2 0c-.5 2-1.7 3.4-4.1 4.5m.6-3a8 8 0 0 0 4 3'],
  SFX:['M2 14v2m3-6v10M8 6v16m3-11v8m3-5v2m3-3v5m3-4v2','M17 1.8c.65 3.5 1.4 4.35 4.9 5-3.5.65-4.25 1.5-4.9 5-.7-3.5-1.5-4.35-5-5 3.5-.65 4.3-1.5 5-5Z'],
  Music:['M9 17V6l12-3v12M9 10l12-3','M9 17.5c0 3.2-6 4.8-6 1.3S9 14 9 17.5Zm12-2c0 3.2-6 4.8-6 1.3s6-4.8 6-1.3Z'],
  clip:['M14.5 20H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v5M3 9h18M10 4 7 9m9-5-3 5','M9 12v5l4-2.5L9 12Zm7 6h6m-3-3v6'],
  dub:['M11 18H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v3M9 8v6l5-3-5-3Z','M15 13h5a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-1l-2.5 2v-2H15a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2Zm1 3.5h3'],
  media:['M15 20H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v5M7 11v2m3-5v8m3-6v4','M16 17.5l3-3 3 3M19 15v7'],
  mic:['M8 7a4 4 0 0 1 8 0v4a4 4 0 0 1-8 0zM5 11a7 7 0 0 0 14 0m-7 7v3m-3 0h6','M8 7h3m-3 3h2.5M16 3l2-2m1 6h2.5'],
  generate:['M6 17c-4-4-1.5-11 4.4-11 4.2 0 6 4.2 4.2 7.3-1.5 2.5-5.9 2-5.9-.9 0-1.7 2-2.6 3.1-1.5M3 20h10a8 8 0 0 0 8-8','M19 1.5q.55 4.1 4 4.5-3.45.4-4 4.5-.55-4.1-4-4.5 3.45-.4 4-4.5Z'],
  history:['M3 8a9 9 0 1 1 0 8M3 3.5V8h4.5','M8 11v3m3-6v8m3-6v5m3-4v2'],
  projects:['M3 8V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8h10','M8 13v2m3-4v6m3-5v4m3-3v1'],
  guide:['M3 7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z','M10 8.5v7l5.5-3.5z'],
  filter:['M3 6h9m5 0h4M3 12h4m5 0h9M3 18h10m5 0h3','M16.5 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM11 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6.5 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z'],
  upload:['M3 14v4a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-4','M12 15V3m-5 5 5-5 5 5'],
  play:['M6.5 5.2c0-1 1-1.6 1.9-1.1l11 6.8a1.3 1.3 0 0 1 0 2.2l-11 6.8c-.9.5-1.9 0-1.9-1.1z',''],
  pause:['M7 5h2v14H7zM15 5h2v14h-2z',''],
  record:['M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Z','M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z'],
  stop:['M6 6h12v12H6z','']
} as const

export function AudioIcon({name,logo=false}:{name:keyof typeof glyphs;logo?:boolean}){
  const [ink,accent]=glyphs[name]
  return <svg className={logo?"audio-icon sound-logo":"audio-icon"} data-mark={name} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d={ink} fill={accent?'none':'currentColor'}/>
    {accent&&<path d={accent} fill={name==='record'?'currentColor':'none'}/>}
  </svg>
}

export function SoundMark({name}:{name:'Translate'|'Music'|'SFX'|typeof speechModels[SpeechModel]['family']}){
  if(name==='Translate'||name==='Music'||name==='SFX')return <AudioIcon name={name} logo/>
  if(name==='Seed'||name==='ByteDance'||name==='Qwen'){
    const logo=name==='Qwen'?'alibaba':'bytedance'
    return <i className="sound-logo" aria-hidden="true" style={{maskImage:'url(/model-creators/'+logo+'.svg)'}}/>
  }
  const paths={
    ElevenLabs:'M6 3h4v18H6zM14 3h4v18h-4z',
    MiniMax:'M2 14c2-9 4-9 6-2s4 7 6 0 4-7 8 1M2 10c3 9 6 9 8 2s4-7 6 0 4 7 6-1'
  }
  const solid=name==='ElevenLabs'
  return <svg className="sound-logo" aria-hidden="true" viewBox="0 0 24 24">
    <path d={paths[name]} fill={solid?'currentColor':'none'} strokeWidth={solid?0:1.75} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
}

export function VoicePrint({name}:{name:string}){
  const tone=Array.from(name).reduce((n,c)=>(n*31+c.charCodeAt(0))%360,0)
  return <svg viewBox="0 0 42 42" className="voice-print" aria-hidden="true">
    <g transform={'rotate('+tone+' 21 21)'} fill="none" stroke="currentColor">
      {Array.from({length:10},(_,i)=><ellipse key={i} cx="21" cy="21" rx={6+i*.64} ry={13+i*.38}
        transform={'rotate('+(i*(5+tone%11))+' 21 21)'} strokeWidth={.85} opacity={.35+i*.07}/>)}
    </g>
  </svg>
}
