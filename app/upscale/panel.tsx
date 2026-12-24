import { Label } from '../i18n'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {Icon} from '../image/edit/icons'
import {defaults,dimensions,fits,models,profiles,videoLooks,type Model,type Settings,type Size} from './render'

function Mark({name}:{name:string}){
  return <i className="up-mark" aria-hidden="true">{name.startsWith('Topaz')?<svg viewBox="0 0 24 24"><path fill="currentColor" d="M0 16h8v8H0zM8 8h8v8H8zM16 0h8v8h-8z"/></svg>:
    name.startsWith('ByteDance')?<svg viewBox="0 0 24 24"><path fill="currentColor" d="M1 2l4 2v17H1zm6 6 4 2v9H7zm6 1 4-2v14l-4-2zm6-6 4-1v20h-4z"/></svg>:
    <Icon name={name==='Text Refine'?'text':name==='Art & CG'?'gallery':name==='High Fidelity v2'?'eye':name==='Low res'?'minus':'select'}/>}</i>
}
function Choice({label,value,options,change}:{label:string,value:string,options:Record<string,string>,change:(name:string)=>void}){
  const [open,show]=useState(false)
  const root=useRef<HTMLDivElement>(null)
  const button=useRef<HTMLButtonElement>(null)
  const menu=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!open)return
    function outside(e:PointerEvent){if(!root.current?.contains(e.target as Node))show(false)}
    document.addEventListener('pointerdown',outside)
    menu.current?.querySelector<HTMLButtonElement>('[aria-selected=true]')?.focus({preventScroll:true})
    menu.current?.scrollIntoView({block:'nearest'})
    return ()=>document.removeEventListener('pointerdown',outside)
  },[open])
  function row(name:string){
    return <><Mark name={name}/><span><b>{name}</b>{options[name]&&<small>{options[name]}</small>}</span></>
  }
  return <div ref={root} className="up-choice" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))show(false)}} onKeyDown={e=>{
    if(e.key==='Escape'){show(false);button.current?.focus()}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault()
      if(!open){show(true);return}
      const nodes=Array.from(menu.current!.querySelectorAll('button'))
      nodes[(nodes.indexOf(document.activeElement as HTMLButtonElement)+(e.key==='ArrowUp'?-1:1)+nodes.length)%nodes.length].focus()
    }
  }}>
    <small>{label}</small>
    <button ref={button} aria-label={label+': '+value} aria-haspopup="listbox" aria-expanded={open} onClick={()=>show(!open)}>
      {row(value)}<Icon name={open?'up':'down'}/>
    </button>
    {open&&<div role="listbox" aria-label={label} ref={menu}>{Object.keys(options).map(name=>
      <button key={name} role="option" aria-selected={value===name} aria-label={name} onClick={()=>{change(name);show(false);button.current?.focus()}}>
        {row(name)}{value===name&&<Icon name="check"/>}
      </button>)}</div>}
  </div>
}
function Meter({label,value,change,hint,unit=''}:{label:string,value:number,change:(v:number)=>void,hint:string,unit?:string}){
  return <label className="up-meter"><small title={hint}>{label} <span>ⓘ</span></small>
    <span><i style={{width:value+'%'}}/>{value}{unit}
      <input type="range" min="0" max="100" aria-label={label} title={hint} value={value} onChange={e=>change(+e.target.value)}/>
    </span></label>
}
type Props={video:boolean,size:Size,s:Settings,set:(s:Settings)=>void,children:ReactNode,busy:boolean}
export function Panel({video,size,s,set,children,busy}:Props){
  const [advanced,expand]=useState(true)
  const output=dimensions(size,video,s)
  const bytedance=s.model==='ByteDance Upscale'
  const patch=(p:Partial<Settings>)=>set({...s,...p})
  const options=video?Object.fromEntries(Object.keys(videoLooks).map(key=>[key,key==='ByteDance Upscale'?'Resize and adjust footage for WebM.':models[key as Model]])):
    {'ByteDance Upscale':models['ByteDance Upscale'],Topaz:models.Topaz,'Topaz Generative':models['Topaz Generative']}
  function choices(label:string,items:number[],value:number,update:(n:number)=>void,format:(n:number)=>string){
    return <div><small>{label}</small><div className="up-tabs" role="group" aria-label={label}>{items.map(n=>{
      const disabled=label==='Scale factor'&&!fits(size,n)
      return <button key={n} disabled={disabled} title={disabled?'Local limit of 8192 px or 32 MP':undefined} aria-pressed={value===n} onClick={()=>update(n)}>{format(n)}</button>
    })}</div></div>
  }
  return <aside className="up-panel">
    <header><h1><Icon name="upscale"/><Label text="Upscale"/></h1><button disabled={busy} onClick={()=>{set(defaults(size,video));expand(true)}}><Icon name="undo"/><Label text="Reset"/></button></header>
    <div className="up-fields" inert={busy}>
      <Choice label="Model" options={options} value={s.model} change={model=>{if(model!==s.model)set(defaults(size,video,model as Model))}}/>
      {video||bytedance?choices('Resolution',video&&s.model!=='FLUX.3 Upscale'?[1920,2048,3840]:[2048,video?3840:4096],s.target,target=>patch({target}),n=>n===1920?'1080p':n===2048?'2K':'4K'):
        choices('Scale factor',[1,2,4,8,16],s.scale,scale=>patch({scale}),n=>'x'+n)}
      {video&&choices('Target FPS',[30,60],s.fps,fps=>patch({fps}),String)}
      {(video||!bytedance)&&<>
        <button className="up-advanced" aria-expanded={advanced} onClick={()=>expand(!advanced)}><Label text="Advanced settings"/><Icon name={advanced?'up':'down'}/></button>
        {advanced&&<div className="up-details">
          <Choice label="Preset" value={s.preset} options={video?Object.fromEntries(Object.keys(videoLooks[s.model]).map(k=>[k,''])):
            Object.fromEntries(Object.entries(profiles).map(([k,v])=>[k,v[2]]))} change={preset=>patch(video?{preset}:{preset,sharp:profiles[preset][0],denoise:profiles[preset][1]})}/>
          {!video&&<>
            <Meter label="Sharpness" value={s.sharp} change={sharp=>patch({sharp})} hint="Increase contrast around edges."/>
            <Meter label="Denoise" value={s.denoise} change={denoise=>patch({denoise})} hint="Smooth noise in areas of similar colour."/>
            <button role="switch" aria-checked={s.face} className="up-toggle" title="Local approximation based on skin tones" onClick={()=>patch({face:!s.face})}><Label text="Face enhancement"/><i/></button>
            {s.face&&<>
              <Meter label="Creativity" value={s.creativity} unit="%" change={creativity=>patch({creativity})} hint="Add fine grain to warm skin tones."/>
              <Meter label="Strength" value={s.strength} unit="%" change={strength=>patch({strength})} hint="Increase local detail on skin tones."/>
            </>}
          </>}
        </div>}
      </>}
    </div>
    <footer><small>{size.width} × {size.height} → {output.width} × {output.height} <Label text="px"/></small>
      <small><Label text="Local simulation ·"/> {video?'Real-time WebM':'PNG'} <Label text="· No provider calls"/></small>{children}</footer>
  </aside>
}
