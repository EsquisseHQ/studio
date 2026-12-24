import { Label } from '../i18n'
import {useRef} from 'react'
import {useRouter} from 'next/navigation'
import {modelIds,speechModels} from '../../lib/speech-catalog'
import {mixes,type Mix} from '../../lib/audio-studio'
import {VideoIcon} from '../video/video-media'
import {SoundMark} from './marks'
import {AudioSelect} from './translate-controls'
import {show} from './speech-pickers'

export type SoundDraft={text:string;effects:number;music:number;mix:Mix}
function Counter({label,value,change}:{label:string;value:number;change:(v:number)=>void}){
  const music=label==='BG music'
  const name=music?'music tracks':'sound effects'
  return <div className="hf-count">
    <strong>{music?<SoundMark name="Music"/>:<SoundMark name="SFX"/>}{label}</strong>
    <button type="button" aria-label={'Fewer '+name} disabled={!value} onClick={()=>change(value-1)}>−</button>
    <b>{value}<small>/4</small></b>
    <button type="button" aria-label={'More '+name} disabled={value===4} onClick={()=>change(value+1)}>+</button>
  </div>
}
export function SoundControls({sound,change}:{sound:SoundDraft;change:(s:SoundDraft)=>void}){
  const router=useRouter()
  const panel=useRef<HTMLDivElement>(null)
  return <>
    <label className="sp-text hf-prompt"><span><Label text="Prompt"/><small><Label text="Optional"/></small></span>
      <textarea aria-label="Prompt" maxLength={2000} value={sound.text} onChange={e=>change({...sound,text:e.target.value})}
        placeholder={'Name the sounds to focus on, e.g. “footsteps on gravel, wind in the trees”'}/></label>
    <div className="hf-pair">
      <Counter label="Sound effects" value={sound.effects} change={effects=>change({...sound,effects})}/>
      <Counter label="BG music" value={sound.music} change={music=>change({...sound,music})}/>
    </div>
    <div className="hf-pair">
      <AudioSelect label="Model" value="Mirelo SFX 2.0" inline rows={[
        {name:'Mirelo SFX 2.0',icon:<SoundMark name="SFX"/>,detail:'Sound effects synced to your video'},
        ...modelIds.map(id=>({...speechModels[id],badge:id==='seed-audio-1.5',icon:<SoundMark name={speechModels[id].family}/>}))
      ]} change={name=>{
        const id=modelIds.find(id=>speechModels[id].name===name)
        if(id)router.push('/audio?mode=speech&model='+id)
      }}/>
      <button type="button" className="hf-mix" aria-haspopup="menu" onClick={e=>{
        const box=panel.current!
        show(box,e.currentTarget,320,220)
        const r=e.currentTarget.getBoundingClientRect()
        if(innerWidth>=761){
          box.style.left=Math.min(innerWidth-box.offsetWidth-8,r.right+6)+'px'
          box.style.top=Math.max(10,Math.min(innerHeight-box.offsetHeight-10,r.top))+'px'
        }
      }}><small>Speech &amp; SFX</small><strong>{mixes[sound.mix][2]}</strong><VideoIcon name="arrow"/></button>
      <div className="sp-fly hf-options hf-trackmenu" ref={panel} popover="auto" role="menu" aria-label="Speech & SFX">
        <small><Label text="Create sound"/></small>
        {(Object.keys(mixes) as Mix[]).map(key=><button type="button" role="menuitemradio" key={key} aria-checked={sound.mix===key} onClick={()=>{change({...sound,mix:key});panel.current?.hidePopover()}}>
          <span>{mixes[key][0]}<small>{mixes[key][1]}</small></span>{sound.mix===key&&<b>✓</b>}
        </button>)}
      </div>
    </div>
  </>
}
