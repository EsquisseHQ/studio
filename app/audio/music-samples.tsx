import { Label } from '../i18n'
import {useEffect,useRef,useState} from 'react'
import {studies} from '../../lib/catalog'
import {VideoIcon} from '../video/video-media'
import {AudioIcon} from './marks'
import {measureAudio} from './speech-takes'

const prompts={
  pulse:'A pulsing analog synth bass, crisp electronic drums and neon keys at 120 BPM.',
  glass:'Bright glass chimes over a sparse, gently swaying beat at 90 BPM.',
  tide:'Slow ambient pads, deep bass and soft waves of reverb at 60 BPM.'
}
type Sample=typeof studies.audio[number]

function Cover({id}:{id:Sample['id']}){
  return <svg className="music-cover" viewBox="0 0 320 144" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {id==='pulse'&&<>
      <circle cx="185" cy="63" r="44" fill="#ffe5c0"/>
      {Array.from({length:13},(_,i)=><path key={i} d={'M0 '+(66+i*6)+'h320'} stroke="#b04667" strokeWidth={1+i/3}/>)}
      <path d="M0 50 42 57 84 80 110 74 142 89 190 96 233 83 260 65 298 47 320 45V144H0Z" fill="#512849"/>
      <path d="M0 67 64 79 103 100 213 99 261 88 320 60V144H0Z" fill="#241b38"/>
      {Array.from({length:19},(_,i)=><path key={i} d={'M185 96L'+(i*32-100)+' 144'} stroke="#f597a3" strokeOpacity=".55"/>)}
      {[99,104,112,124,141].map(y=><path key={y} d={'M0 '+y+'h320'} stroke="#f597a380"/>)}
    </>}
    {id==='glass'&&<g transform="translate(158,76) rotate(-26)">
      {Array.from({length:32},(_,i)=><ellipse key={i} rx={42+i*2.7} ry={62-i*1.35} transform={'rotate('+(i*4.5)+')'} fill="#6850c609" stroke={i%3?'#f0edff':'#8de6ff'} strokeWidth={1.6} opacity={.35+i/60}/>)}
    </g>}
    {id==='tide'&&<>
      <circle cx="120" cy="54" r="24" fill="#fff5da"/>
      {Array.from({length:23},(_,i)=><path key={i} d={'M-10 '+(60+i*6)+' C68 '+(102-i)+' 91 '+(8+i*7)+' 183 '+(86+i*3)+' S265 '+(22+i*6)+' 340 '+(66+i*5)+'V220H-10Z'} fill={'hsl('+(178+i)+',50%,'+(40-i)+'%)'} stroke="#befff6" strokeOpacity=".48" strokeWidth=".8"/>)}
    </>}
  </svg>
}

function SampleCard({sample,choose}:{sample:Sample;choose:(prompt:string)=>void}){
  const {name,id,detail}=sample
  const player=useRef<HTMLAudioElement>(null)
  const [playing,setPlaying]=useState(false)
  const [played,setPlayed]=useState(0)
  const [peaks,setPeaks]=useState<number[]>([])
  const [error,setError]=useState(false)
  const src='/media/'+id+'.wav'
  useEffect(()=>{
    const controller=new AbortController()
    fetch(src,{signal:controller.signal}).then(response=>response.blob()).then(measureAudio)
      .then(wave=>{if(!controller.signal.aborted)setPeaks(wave.peaks)}).catch(()=>{})
    return ()=>controller.abort()
  },[src])
  return <article className={'music-card music-'+id} aria-labelledby={'sample-'+id}>
    <audio ref={player} src={src} preload="none" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}
      onTimeUpdate={e=>setPlayed(e.currentTarget.currentTime/e.currentTarget.duration||0)} onEnded={()=>setPlayed(0)}/>
    <button className="music-listen" aria-label={(playing?'Pause ':'Play ')+name} onClick={()=>{
      setError(false)
      if(playing)player.current?.pause()
      else player.current?.play().catch(()=>setError(true))
    }}>
      <Cover id={id}/><span>{detail}</span><b><AudioIcon name={playing?'pause':'play'}/></b>
      <div aria-hidden="true">{peaks.map((height,i)=><i key={i} data-played={i/peaks.length<played} style={{height:Math.max(7,height)+'%'}}/>)}</div>
    </button>
    <div>
      <a id={'sample-'+id} href={'/audio?study='+id}>{name}</a>
      <p>{error?'Playback unavailable.':prompts[id]}</p>
      <div><button onClick={()=>choose(prompts[id])}><VideoIcon name="references"/><Label text="Use prompt"/></button>
        <a href={src} download={id+'.wav'} aria-label="Download WAV" aria-describedby={'sample-'+id} title="Download WAV"><VideoIcon name="download"/></a></div>
    </div>
  </article>
}

export function MusicSamples({choose}:{choose:(prompt:string)=>void}){
  return <section className="sp-group music-samples" aria-label="Music samples">
    <h2><Label text="Music samples"/></h2>
    <div>{studies.audio.map(sample=><SampleCard key={sample.id} sample={sample} choose={choose}/>)}</div>
  </section>
}
