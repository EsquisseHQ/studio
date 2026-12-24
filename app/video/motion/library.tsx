import { Label } from '../../i18n'
import {useEffect,useRef,useState} from 'react'
import {useVideoState} from '../video-session'
import {VideoIcon} from '../video-media'

const categories=['Community','Lifestyle','Fun','Pets','With friends','Music videos','Sports'] as const
const clips=[
  ['band','Crowd sway','With friends','Music videos'],
  ['glide','Skateboard glide','Sports','Lifestyle'],
  ['groove','Studio groove','Music videos','Fun'],
  ['coupe','Tunnel chase','Sports'],
  ['party','House party','With friends','Fun'],
  ['solo','Acoustic solo','Music videos'],
  ['paws','Playful paws','Pets','Fun'],
  ['training','Football practice','Sports'],
  ['wave','Water level','Lifestyle'],
  ['shuffle','Living room shuffle','Fun','Lifestyle'],
  ['strum','Stage lights','Music videos'],
  ['concrete','Vanishing point','Lifestyle']
]
export const motions=clips.map(([id,name,...tags],index)=>{
  const studio=['coupe','wave','concrete'].includes(id)
  return {id,name,tags,index,src:(studio?'/media/':'/motion/')+id+'.mp4',
    poster:(studio?'/studies/':'/motion/')+id+'.webp',portrait:['glide','party','solo'].includes(id),
    duration:studio||id==='groove'?4:6}
})
export type Motion=typeof motions[number]

function Tile({item,selected,pick}:{item:Motion,selected:boolean,pick:()=>void}){
  const player=useRef<HTMLVideoElement>(null)
  function preview(){
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)void player.current?.play().catch(()=>{})
  }
  return <button aria-pressed={selected} aria-label={'Use '+item.name} data-tall={item.portrait}
    onMouseEnter={preview} onFocus={preview} onBlur={()=>player.current?.pause()} onMouseLeave={()=>player.current?.pause()} onClick={pick}>
    <video muted loop playsInline preload="none" ref={player} poster={item.poster} src={item.src}/>
    <span><VideoIcon name={selected?'check':'rerun'}/>{selected?'Selected':item.duration+'s'}<b>{item.name}</b></span>
  </button>
}

export function MotionLibrary({owner,selected,choose}:{owner:string|null,selected?:string,choose:(m:Motion)=>Promise<boolean>}){
  const [category,filter]=useVideoState<string>('library.category','Community')
  const [latest,sort]=useVideoState('library.latest',false)
  const [counts,setCounts]=useState<Record<string,number>>({})
  const key='esquisse.motions.'+(owner??'guest')
  useEffect(()=>{try{setCounts(JSON.parse(localStorage.getItem(key)??'{}')??{})}catch{}},[key])
  const visible=motions.filter(m=>category==='Community'||m.tags.includes(category))
    .sort((a,b)=>latest?b.index-a.index:(counts[b.id]||0)-(counts[a.id]||0))
  async function pick(item:Motion){
    if(!await choose(item))return
    const next={...counts,[item.id]:(counts[item.id]||0)+1}
    setCounts(next)
    try{localStorage.setItem(key,JSON.stringify(next))}catch{}
  }
  return <div className="mc-library">
    <div className="mc-intro"><h2><Label text="Turn one video into many"/></h2>
      <p><Label text="Pick a motion for your characters, locations and products, or replace a single element while keeping the rest of the shot intact."/></p>
    </div>
    <div className="mc-filters">
      <div role="group" aria-label="Motion categories">{categories.map(c=>
        <button key={c} aria-pressed={category===c} onClick={()=>filter(c)}>{c}</button>)}</div>
      <div role="group" aria-label="Motion order">
        <button aria-pressed={!latest} title="Most used in this browser, then featured motions" onClick={()=>sort(false)}><VideoIcon name="trend"/><Label text="Trending"/></button>
        <button aria-pressed={latest} title="Latest additions to this library" onClick={()=>sort(true)}><VideoIcon name="clock"/><Label text="Latest"/></button>
      </div>
    </div>
    <div className="mc-tiles">{visible.map(m=><Tile key={m.id} item={m} selected={selected===m.id} pick={()=>void pick(m)}/>)}</div>
    <a className="mc-credits" href="/motion/credits.md" target="_blank" rel="noreferrer">Esquisse &amp; Pexels · Clip credits</a>
  </div>
}
