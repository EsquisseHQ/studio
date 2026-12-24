import { Label } from '../../i18n'
import {useRef,useState} from 'react'
import {FilePreview,VideoIcon} from '../video-media'
import {motions} from '../motion/library'

// Keep preset keys stable for saved renders. Each preview uses a bundled sample.
export const presets={
  'Floating fall':['floating-fall','Motion','Follow a backward fall in slow motion. Suspend the subject and their belongings in midair, glide past the suspended objects in close-up, then pull wide as gravity returns.'],
  'Studio slide':['studio-slide','Camera','Start on a studio portrait and slide rapidly sideways through a sequence of studio sets, keeping the subject in the same position in frame.'],
  'Eyes in':['eyes-in','Camera','Push from a centered portrait into an extreme close-up of the eye. Pass through the pupil into a new view of the scene.'],
  'Wild ride':['wild-ride','Motion','Track the subject on a fast, playful ride through the scene. Keep their face sharp against the rush of motion in the background.'],
  'Clones':['clones','Motion','Reveal multiple identical copies of the subject moving in sync in the same location. Keep every reflection, shadow and outfit consistent.'],
  'Dolly zoom':['concrete','Camera','Dolly toward the subject while zooming out, keeping the subject the same size as the background stretches away.'],
  'Orbit':['groove','Camera','Orbit smoothly around the subject, holding focus throughout the shot.'],
  'Golden hour':['wave','Light','Warm dusk light moves over the scene with soft lens flare.'],
  'Freeze time':['training','Motion','Hold the subject frozen in time while the camera arcs around them.'],
  'Night drive':['coupe','Light','Moving neon reflections sweep over the subject at night.'],
  'Flash cuts':['party','Light','Cut between a series of short candid poses separated by brief photographic flashes.'],
  'Stage lights':['strum','Light','Sweep beams of colored light through haze behind the subject. Follow the performance with a handheld camera.'],
  'Speed ramp':['shuffle','Motion','Accelerate into the main gesture, slow to a near freeze at its peak, then smoothly return to real time.'],
  'Rack focus':['paws','Camera','Start with the foreground in focus. Shift focus smoothly to the subject behind it with a shallow depth of field.'],
  'Crowd wave':['band','Motion','A continuous wave of movement rolls across the crowd behind the subject in time with the music.'],
  'Custom':['solo','Custom','Follow the visual reference and the requested motion.']
} as const
export type Effect=keyof typeof presets
export type EffectSlot='Character'|'Location'|'Products'
export type Cast=Record<EffectSlot,File[]>
export const emptyCast:Cast={Character:[],Location:[],Products:[]}
const names=Object.keys(presets) as Effect[]
const slots=Object.keys(emptyCast) as EffectSlot[]
const tabs=['All','Camera','Motion','Light','Custom']

function media(name:Effect){
  const id=presets[name][0]
  return motions.find(c=>c.id===id)??{src:'/effects/'+id+'.mp4',poster:'/effects/'+id+'.webp'}
}

function Preview({name,hero=false}:{name:Effect,hero?:boolean}){
  const clip=media(name)
  const ref=useRef<HTMLVideoElement>(null)
  return <video ref={ref} muted playsInline loop preload={hero?'metadata':'none'} poster={clip.poster} src={clip.src}
    autoPlay={hero&&typeof window!=='undefined'&&!matchMedia('(prefers-reduced-motion: reduce)').matches}
    onMouseEnter={()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)void ref.current?.play().catch(()=>{})}}
    onMouseLeave={()=>{if(!hero)ref.current?.pause()}}/>
}

export function EffectPicker({effect,choose}:{effect:Effect,choose:(name:Effect)=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [category,filter]=useState('All')
  const [query,search]=useState('')
  const visible=names.filter(name=>(category==='All'||category===presets[name][1])&&
    name.toLowerCase().includes(query.trim().toLowerCase()))
  function reset(){filter('All');search('')}
  return <>
    <button className="fx-feature" aria-label="Preset" aria-haspopup="dialog" onClick={()=>dialog.current?.showModal()}>
      <div className="fx-current">
        <Preview key={effect} name={effect} hero/>
        <span><small><Label text="Effects"/></small><strong>{effect}</strong></span>
      </div>
      <div className="fx-browse">
        {names.filter(name=>name!==effect).slice(0,4).map(name=><img key={name} alt="" src={media(name).poster}/>)}
        <span><b>+</b><Label text="More presets"/></span>
      </div>
    </button>
    <dialog ref={dialog} className="fx-modal" aria-label="Effect presets" onClose={reset}
      onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      <div>
        <header><h2><Label text="Effects"/></h2><button aria-label="Close presets" onClick={()=>dialog.current?.close()}><VideoIcon name="close"/></button></header>
        <div className="fx-tools">
          {tabs.map(t=><button key={t} aria-pressed={t===category} onClick={()=>filter(t)}>{t}</button>)}
          <input type="search" aria-label="Search presets" placeholder="Search presets" value={query} onChange={e=>search(e.target.value)}/>
        </div>
        <div className="fx-grid">
          {visible.map(name=><button key={name} aria-label={name} aria-pressed={effect===name}
            onClick={()=>{choose(name);dialog.current?.close()}}>
            <Preview name={name}/><strong>{name}</strong>
            {name===effect&&<i><VideoIcon name="check"/></i>}
          </button>)}
        </div>
        {!visible.length&&<button className="fx-clear" onClick={reset}><Label text="No matches · Clear filters"/></button>}
        <p><Label text="Sample footage for inspiration. The selected preset guides the motion and lighting of your generation."/></p>
      </div>
    </dialog>
  </>
}

const icons={
  Character:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0',
  Location:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  Products:'M3 8h18v13H3zM8 11V7a4 4 0 0 1 8 0v4'
}
export function EffectReferences({cast,pick,change,drop}:{cast:Cast,pick:(slot:EffectSlot)=>void,change:(cast:Cast)=>void,drop:(slot:EffectSlot,files:File[])=>void}){
  return <div className="fx-refs">{slots.map(slot=>{
    const files=cast[slot],limit=slot==='Products'?3:1
    const hint=slot==='Character'?'Required':slot==='Products'?'Optional · up to 3':'Optional'
    return <div className="fx-slot" key={slot} onDrop={e=>{
      e.preventDefault()
      drop(slot,Array.from(e.dataTransfer.files))
    }}>
      <button aria-label={slot+' '+hint} onClick={()=>pick(slot)} disabled={files.length>=limit&&limit>1}>
        {!files.length?<svg width="25" height="25" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d={icons[slot]}/></svg>:
          <span>{files.map((file,i)=><FilePreview key={i} file={file}/>)}</span>}
        <b>{slot}{slot==='Character'&&<em>*</em>}</b>
        {slot==='Products'&&files.length<3&&<small>+</small>}
      </button>
      {files.map((file,i)=><button className="fx-remove" key={i} aria-label={'Remove '+slot+' '+(i+1)} title={'Remove '+file.name}
        onClick={()=>change({...cast,[slot]:files.filter((_,index)=>index!==i)})}><VideoIcon name="close"/></button>)}
    </div>
  })}</div>
}
