import { Label } from '../i18n'
import {AudioIcon} from './marks'
import type {AudioMode,Take} from './speech-takes'
import {useEffect,useRef,useState} from 'react'
import {VideoIcon} from '../video/video-media'

function Waves({i}:{i:number}){
  return <div>{Array.from({length:64},(_,k)=><i key={k} style={{height:2+Math.abs(Math.sin(k*17+i)*Math.cos(k*.23+i))*18}}/>)}</div>
}
export function AudioHelp({mode}:{mode:AudioMode}){
  const sfx=mode==='sfx'
  const voice=mode==='voice'
  return <div className={'hf-help'+(sfx?' hf-stage':'')}>
    <div className="audio-intro"><h2>{sfx?'Build a soundtrack':voice?'Change the voice':'Translate your video'}</h2>
      <p>{sfx?'Upload a clip, then choose how many sound effects and music tracks to create.':voice?'Choose a voice and add your recording to keep the original timing and delivery.':'Add a clip, choose a language and select a dubbing model.'}</p>
    </div>
    <section>
      {sfx?<><video muted loop autoPlay playsInline src="/motion/band.mp4" poster="/motion/band.webp"/>
        {(['voice','SFX','Music'] as const).map((mark,i)=><div className="hf-wave" key={mark}>
          <AudioIcon name={mark}/><strong>{['Voice','Effects','Music'][i]}</strong><Waves i={i}/><Waves i={i+4}/>
        </div>)}</>:
        <div className="hf-duet">
          {['Original',voice?'New voice':'French'].map((name,i)=><div key={name}>
            <video muted loop playsInline autoPlay src="/motion/solo.mp4" poster="/motion/solo.webp"/>
            <span>{voice?<AudioIcon name={i?'voice':'mic'}/>:<img src={'/audio-flags/'+(i?'fr':'us')+'.svg'} alt=""/>}{!voice&&!i?'English':name}</span>
            <div className="duet-wave"><Waves i={i}/></div>
          </div>)}
          <b><AudioIcon name={voice?'voice':'Translate'}/></b>
        </div>}
    </section>
  </div>
}

export function SoundProject({take,reuse}:{take:Take;reuse:(take:Take)=>void}){
  const video=useRef<HTMLVideoElement>(null)
  const root=useRef<HTMLElement>(null)
  const [urls,set]=useState<string[]>([])
  const [muted,mute]=useState<string[]>(()=>take.tracks!.filter(t=>/ [234]$/.test(t.name)).map(t=>t.name))
  useEffect(()=>{
    const list=[take.audio!,...take.tracks!.map(t=>t.blob)].map(blob=>URL.createObjectURL(blob))
    set(list)
    return ()=>list.forEach(url=>URL.revokeObjectURL(url))
  },[take.audio,take.tracks])
  function align(){
    const v=video.current!
    root.current?.querySelectorAll('audio').forEach(player=>{
      player.currentTime=v.currentTime
      if(v.paused)player.pause()
      else void player.play().catch(()=>{})
    })
  }
  return <article ref={root} className="hf-project" aria-label="SFX project">
    <video src={urls[0]} ref={video} controls playsInline muted onPlay={align} onPause={align} onSeeked={align}/>
    <div><strong>{take.script}</strong>
      {take.tracks!.map(({name,blob},i)=><div key={name} className="hf-wave">
        <audio muted={muted.includes(name)} src={urls[i+1]}/>
        <button aria-pressed={!muted.includes(name)} onClick={()=>mute(muted.includes(name)?muted.filter(n=>n!==name):[...muted,name])}>{name}</button>
        <Waves i={i}/><a aria-label={'Download '+name} download={name+(blob.type==='audio/mp4'?'.m4a':'.mp3')} href={urls[i+1]}><VideoIcon name="download"/></a>
      </div>)}
      <button onClick={()=>reuse(take)}><Label text="Reuse project"/></button>
    </div>
  </article>
}
