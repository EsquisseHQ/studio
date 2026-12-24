import { Label } from '../i18n'
import {useId,useRef,useState,type ReactNode} from 'react'
import {dubLanguages,seedLanguages,type DubModel} from '../../lib/audio-studio'
import {VideoIcon} from '../video/video-media'
import {SearchIcon} from '../studio-search'
import {show} from './speech-pickers'
import {SoundMark,AudioIcon} from './marks'

type Item={name:string;icon?:ReactNode;detail?:string;badge?:boolean}
export function AudioSelect({label,value,rows,change,inline=false}:{label:string;value:string;rows:Item[];change:(name:string)=>void;inline?:boolean}){
  const [query,search]=useState('')
  const [open,setOpen]=useState(false)
  const panel=useRef<HTMLDivElement>(null)
  const anchor=useRef<HTMLButtonElement>(null)
  const id=useId()
  const model=label==='Model'
  const selected=rows.find(item=>item.name===value)
  const visible=rows.filter(item=>item.name.toLowerCase().includes(query.trim().toLowerCase()))
  function pick(name:string){
    panel.current?.hidePopover()
    anchor.current?.focus({preventScroll:true})
    change(name)
  }
  return <div className={'hf-select'+(inline?' hf-inline':'')}>
    <button type="button" ref={anchor} aria-expanded={open} aria-controls={id} aria-haspopup="dialog" aria-label={label+' '+value}
      onClick={e=>{
        if(open){panel.current?.hidePopover();return}
        search('')
        const box=panel.current!
        show(box,e.currentTarget,368,model&&rows.length===2?180:385)
        const r=e.currentTarget.getBoundingClientRect()
        if(innerWidth>=761){
          box.style.left=Math.min(innerWidth-box.offsetWidth-10,r.right+4)+'px'
          box.style.top=Math.max(8,Math.min(r.top,innerHeight-(model?rows.length===2?180:580:385)-12))+'px'
        }
        box.querySelector('input')?.focus({preventScroll:true})
        box.querySelector('.hf-options')?.scrollTo(0,0)
      }}>
      <small>{label}</small><strong>{(!model||inline)&&selected?.icon}{value}{model&&!inline&&selected?.icon}</strong><VideoIcon name="arrow"/>
    </button>
    <div className="sp-fly hf-menu" ref={panel} popover="auto" id={id} role="dialog" aria-label={label} onToggle={e=>setOpen(e.newState==='open')}>
      <label className="sp-search"><SearchIcon/><input value={query} type="search" aria-label={'Search '+(model?'models':'languages')} placeholder="Search..." onChange={e=>search(e.target.value)}
        onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(visible.length)pick(visible[0].name)}}}/></label>
      <div className="hf-options">{model&&<small><AudioIcon name="generate"/> <Label text="Featured models"/></small>}
        {visible.map(({name,icon,detail,badge})=><button type="button" key={name} aria-label={name} aria-pressed={value===name} onClick={()=>pick(name)}>
          {icon}<span>{name}{badge&&<em>NEW</em>}{detail&&<small>{detail}</small>}</span>
          {value===name&&<b aria-hidden="true">✓</b>}
        </button>)}
        {!visible.length&&<p><Label text="No results"/></p>}
      </div>
    </div>
  </div>
}

const flags:Record<string,string>={en:'us',zh:'cn',ja:'jp',ko:'kr',hi:'in',ar:'sa',fil:'ph',sv:'se',da:'dk',el:'gr',vi:'vn',cs:'cz',ms:'my',pt:'br'}
function Flag({code}:{code:string}){
  const country=flags[code]||code.split('-').pop()!.toLowerCase()
  return <img className="hf-flag" alt="" src={'/audio-flags/'+country+'.svg'}/>
}
export function TranslateControls({model,language,change}:{model:DubModel;language:string;change:(model:DubModel,language:string)=>void}){
  const languages=model==='ElevenLabs'?dubLanguages:seedLanguages
  return <>
    <AudioSelect label="Language" value={language} rows={Object.entries(languages).map(([name,code])=>({name,icon:<Flag code={code}/>}))} change={name=>change(model,name)}/>
    <AudioSelect label="Model" value={model} rows={[
      {name:'ElevenLabs',icon:<SoundMark name="ElevenLabs"/>},
      {name:'Seed Audio 1.5',icon:<SoundMark name="Seed"/>,badge:true}
    ]} change={name=>{
      const list=name==='ElevenLabs'?dubLanguages:seedLanguages
      change(name as DubModel,Object.hasOwn(list,language)?language:'English')
    }}/>
  </>
}
