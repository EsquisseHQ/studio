import { Label } from '../i18n'
import {AudioIcon,VoicePrint} from './marks'
import {useEffect,useId,useRef,useState,type CSSProperties} from 'react'
import {cast} from '../../lib/speech-catalog'
import {VideoIcon} from '../video/video-media'
import {CustomVoice} from './custom-voice'
import {show} from './speech-pickers'


const presets=[...cast,...[
  ['Laura','female','Enthusiastic, Quirky','FGY2WhTYpPnrIDTdsKH5/67341759-ad08-41a5-be6e-de12fe448618'],
  ['Charlie','male','Deep, Confident, Energetic','IKne3meq5aSn9XLyUdCD/102de6f2-22ed-43e0-a1f1-111fa75c5481'],
  ['George','male','Warm, Captivating Storyteller','JBFqnCBsd6RMkjVDRZzb/e6206d1a-0721-4787-aafb-06a6e705cac5'],
  ['Brian','male','Deep, Resonant, Comforting','nPczCjzI2devNBz1zQrb/2dd3e72c-4fd3-42f1-93ea-abc5d4e5aa1d'],
  ['Bill','male','Wise, Mature, Balanced','pqHfZKP75CvOlQylNhV4/d782b3ff-84ba-4029-848c-acf01285524d'],

].map(([name,gender,detail,path])=>({name,gender,detail,preview:path?'https://storage.googleapis.com/eleven-public-prod/premade/voices/'+path+'.mp3':''}))]

const age=(name:string)=>name==='Bill'?'Old':['Sarah','Laura','Charlie','Harry','Liam','Will','Jessica'].includes(name)?'Young':'Middle aged'
type Props={name:string;reference?:File;voices:File[];add:(f:File)=>void;choose:(name:string,reference?:File)=>void}
export function VoicePicker({name,reference,voices,add,choose}:Props){
  const panel=useRef<HTMLDivElement>(null)
  const audio=useRef<HTMLAudioElement>(null)
  const url=useRef('')
  const id=useId()
  const [custom,setCustom]=useState(false)
  const [filters,showFilters]=useState(false)
  const [filter,set]=useState(['All','',''])
  const [playing,play]=useState('')
  const [error,warn]=useState('')
  const [open,setOpen]=useState(false)
  const current=presets.find(v=>v.name===name)
  useEffect(()=>()=>{if(url.current)URL.revokeObjectURL(url.current)},[])
  function stop(){
    audio.current?.pause();play('')
    if(url.current){URL.revokeObjectURL(url.current);url.current=''}
  }
  function listen(key:string,source:Blob|string){
    stop();warn('')
    if(playing===key)return
    const player=audio.current!
    player.src=typeof source==='string'?source:(url.current=URL.createObjectURL(source))
    play(key)
    player.play().catch(e=>{if(e.name!=='AbortError'){play('');warn('Preview unavailable.')}})
  }
  function select(name:string,file?:File){
    stop();warn('');choose(name,file);panel.current?.hidePopover()
  }
  const userVoices=voices.map(f=>({name:f.name.replace(/\.(wav|mp3)$/i,''),gender:'Custom',file:f,preview:''}))
  const library:{name:string;gender:string;file?:File;preview:string}[]=[...userVoices,...presets]
  const matches=library.filter(v=>v.file?!filter[1]&&!filter[2]:
    filter[0]==='All'&&(!filter[1]||v.gender===filter[1].toLowerCase())&&(!filter[2]||filter[2]===age(v.name)))
  return <div className="vc-picker">
    <button type="button" className="sp-upload-trigger vc-pick" aria-label={name?'Change voice: '+(reference?.name||name):'Pick a voice'} aria-expanded={open} aria-controls={id} onClick={e=>{
      if(open){panel.current?.hidePopover();return}
      stop();warn('');showFilters(false)
      show(panel.current!,e.currentTarget,657,770,true)
      if(innerWidth>=761){const rect=e.currentTarget.closest('form')!.getBoundingClientRect()
        panel.current!.style.left=Math.min(innerWidth-panel.current!.offsetWidth-12,rect.right+24)+'px'}
    }}>
      <small>{name?'Change':'Required'}</small><i className="vc-orb"><AudioIcon name="voice"/></i>
      <strong>{reference?.name.replace(/\.(wav|mp3)$/i,'')||name||'Pick a voice'}</strong>
      <span>{reference?'Custom voice':current?.detail||'Choose a preset or an uploaded voice'}</span>
    </button>
    {name&&<div className="vc-quick">
      {(reference||current?.preview)&&<button type="button" aria-label={playing==='selected'?'Pause selected voice':'Preview selected voice'} onClick={()=>listen('selected',reference||current!.preview)}><AudioIcon name={playing==='selected'?'pause':'play'}/></button>}
      <button type="button" aria-label="Remove voice" onClick={()=>select('')}><VideoIcon name="close"/></button>
    </div>}
    {!open&&error&&<p role="alert">{error}</p>}
    <div className="sp-fly hf-voices" ref={panel} id={id} role="dialog" aria-label="Select or Add a Voice" popover="auto"
      onToggle={e=>{setOpen(e.newState==='open');if(e.newState==='closed'){stop();warn('')}}}>
      <div className="hf-banner">
        <button type="button" className="hf-x" aria-label="Close" onClick={()=>panel.current?.hidePopover()}><VideoIcon name="close"/></button>
        <div><h2><Label text="Voice library"/></h2><p><Label text="Preview a voice, record your own or upload a sample."/></p>
        <button type="button" aria-label="Create custom voice" onClick={()=>{stop();panel.current?.hidePopover();setCustom(true)}}><AudioIcon name="mic"/><Label text="Create custom voice"/></button></div>
        <aside aria-hidden="true"><div>{Array.from({length:34},(_,i)=><i key={i} style={{height:10+Math.abs(Math.sin(i*7.4))*46}}/>)}</div>
          <b><AudioIcon name="mic"/></b>
        </aside>
      </div>
      <section><header><Label text="Voices"/><button type="button" aria-expanded={filters} onClick={()=>showFilters(!filters)}><AudioIcon name="filter"/><Label text="Filter"/></button>
        {filters&&<div className="hf-options hf-filter">
          {[['Show','All','Custom'],['Gender','Female','Male'],['Age','Young','Middle aged','Old']].map(([group,...choices],i)=><div key={group}><small>{group}</small>
            {choices.map(choice=><button type="button" key={choice} aria-label={choice} aria-pressed={filter[i]===choice} onClick={()=>{
              const next=[...filter];next[i]=i&&filter[i]===choice?'':choice
              set(i===0?[choice,'','']:['All',next[1],next[2]]);showFilters(false)
            }}>{choice}{filter[i]===choice&&<b>✓</b>}</button>)}</div>)}
        </div>}
      </header>
      {error&&<p role="alert">{error}</p>}
      <div className="sp-cast" onClick={()=>showFilters(false)}>
        {matches.map((v,i)=><div className="sp-voice" key={v.name+i} style={{'--hue':215+Array.from(v.name).reduce((sum,c)=>sum+c.charCodeAt(0),0)%121} as CSSProperties}>
          <button type="button" aria-label={'Select '+v.name} aria-pressed={v.file?v.file===reference:v.name===name} onClick={()=>select(v.file?'custom':v.name,v.file)}><i><VoicePrint name={v.name}/></i><span><strong>{v.name}</strong><small>{v.gender}</small></span></button>
          <button type="button" className="sp-audition" aria-label={(playing===v.name?'Pause ':'Preview ')+v.name} onClick={()=>listen(v.name,v.file||v.preview)}>
            <b><AudioIcon name={playing===v.name?'pause':'play'}/></b><span>{Array.from({length:43},(_,j)=><i key={j} style={{height:3+Math.round(Math.abs(Math.cos(j*.17+i)*Math.sin(j*.77+i))*20)}}/>)}</span>
          </button>
        </div>)}
        {!matches.length&&<p><Label text="No matching voices"/></p>}
      </div></section>
    </div>
    {custom&&<CustomVoice close={()=>setCustom(false)} save={f=>{add(f);select('custom',f);setCustom(false)}}/>}
    <audio ref={audio} onEnded={stop}/>
  </div>
}
