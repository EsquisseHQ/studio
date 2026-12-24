import { Label } from '../../i18n'
import {useRef,useState,type PointerEvent,type ReactNode} from 'react'
import {Icon} from './icons'
import {tools,type Adjustment} from './effects'
import {groups,defaultValues,limits,looks,type Group} from './grading'
import {detectText} from './layer-operations'
import {openImage,type Project} from './projects'
import {Picture} from './picture'

type Patch=(changes:Partial<Adjustment>)=>void
type Controls={a:Adjustment;set:Patch}
type Props=Controls&{
  doc:Project;base:HTMLCanvasElement;image?:HTMLCanvasElement;original:boolean
  reset:()=>void;back:()=>void;close:()=>void;apply:()=>void;save:()=>void
  prepare:(prompt:string)=>void;library:()=>void;saved:boolean
}

function Tabs({name,options,value,select,unavailable=[]}:{name:string;options:string[];value:string;select:(s:string)=>void;unavailable?:string[]}){
  return <div className="lp-tabs" role="tablist" aria-label={name}>
    {options.map(s=><button key={s} role="tab" disabled={unavailable.includes(s)} aria-selected={value===s} onClick={()=>select(s)}>{s}</button>)}
  </div>
}
function Range({name,value,min=0,max=100,step=1,unit='',set}:{name:string;value:number;min?:number;max?:number;step?:number;unit?:string;set:(n:number)=>void}){
  const fill=(value-min)*100/(max-min)+'%'
  return <label className="lp-range" style={{background:'linear-gradient(90deg,#ffffff22 '+fill+',#ffffff08 '+fill+')'}}>
    <span>{name}</span><b>{value.toFixed(Math.max(0,-Math.log10(step)))}{unit}</b>
    <input type="range" aria-label={name} value={value} min={min} max={max} step={step} onChange={e=>set(+e.target.value)}/>
  </label>
}
function Toggle({name,on,change}:{name:string;on:boolean;change:()=>void}){
  return <button className="lp-switch" aria-label={name} role="switch" aria-checked={on} onClick={change}><i/></button>
}
function Guide({art,children}:{art:string;children:ReactNode}){
  return <div className="lp-guide"><h4><Label text="ⓘ　How it works"/></h4>
    <div><img src={'/studies/'+art+'.webp'} alt=""/>{art==='wave'&&<b>TIDE</b>}</div>
    <p>{children}</p></div>
}

export function CropFrame({a,set}:Controls){
  const [x,y,r,b]=a.frame
  const w=Math.max(1,r)-Math.min(x,0),h=Math.max(1,b)-Math.min(y,0)
  function drag(e:PointerEvent<HTMLButtonElement>,dir:string){
    const target=e.currentTarget,rect=target.parentElement!.getBoundingClientRect()
    const dx=e.clientX,dy=e.clientY
    target.setPointerCapture(e.pointerId)
    target.onpointermove=ev=>{
      const u=(ev.clientX-dx)*(r-x)/rect.width,v=(ev.clientY-dy)*(b-y)/rect.height
      set({frame:[
        dir.includes('w')?Math.max(-1,Math.min(r-.05,x+u)):x,
        dir.includes('n')?Math.max(-1,Math.min(b-.05,y+v)):y,
        dir.includes('e')?Math.min(2,Math.max(x+.05,r+u)):r,
        dir.includes('s')?Math.min(2,Math.max(y+.05,b+v)):b
      ]})
    }
    target.onlostpointercapture=()=>{target.onpointermove=null}
  }
  return <div className="lp-frame" style={{left:Math.max(x,0)/w*100+'%',top:Math.max(y,0)/h*100+'%',width:(r-x)/w*100+'%',height:(b-y)/h*100+'%'}}>
    {['nw','n','ne','e','se','s','sw','w'].map(dir=><button key={dir} aria-label={'Resize '+dir}
      style={{left:dir.includes('w')?0:dir.includes('e')?'100%':'50%',top:dir.includes('n')?0:dir.includes('s')?'100%':'50%',cursor:dir+'-resize'}}
      onPointerDown={e=>drag(e,dir)} />)}
  </div>
}

const lightPositions:Record<string,[number,number]>={Top:[.5,0],Front:[.5,.5],Right:[1,.5],Left:[0,.5],Back:[.5,.5],Bottom:[.5,1]}
function Orbit({a,set,doc}:Controls&{doc:Project}){
  const camera=a.tool==='angles'
  const x=camera?50+Math.sin(a.turn*Math.PI/180)*42:a.position.x*88+6
  const y=camera?50-a.tilt*.65:a.position.y*88+6
  function move(e:PointerEvent<HTMLDivElement>){
    const rect=e.currentTarget.getBoundingClientRect()
    const bound=(v:number)=>Math.min(1,Math.max(0,v))
    const u=bound((e.clientX-rect.left)/rect.width),v=bound((e.clientY-rect.top)/rect.height)
    set(camera?{turn:Math.round(u*7)*45,tilt:60-Math.round(v*3)*30}:{position:{x:u,y:v},back:false})
  }
  return <>
    {!camera&&<><small><Label text="Quick select"/></small><div className="lp-quick">{Object.entries(lightPositions).map(([name,[x,y]])=>
      <button key={name} aria-pressed={a.back?name==='Back':name!=='Back'&&x===a.position.x&&y===a.position.y}
        onClick={()=>set({position:{x,y},back:name==='Back'})}>{name}</button>)}</div></>}
    <div className="lp-orbit">
      <p><Label text="Hold and drag to change"/><br/>{camera?'camera angle':'light direction'}</p>
      <div className="lp-sphere" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);move(e)}}
        onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))move(e)}}>
        <Picture data={doc.thumbnail}/>
        <i style={{left:x+'%',top:y+'%',background:camera?'var(--lavender)':a.color,opacity:a.back||camera&&a.turn>90&&a.turn<270?.5:1}}/>
        {(['up','next','down','back'] as const).map((dir,i)=><button key={dir} aria-label={'Adjust '+['up','right','down','left'][i]}
          onPointerDown={e=>e.stopPropagation()} onClick={()=>{
            const dx=[0,1,0,-1][i],dy=[-1,0,1,0][i],bound=(v:number)=>Math.min(1,Math.max(0,v))
            set(camera?{turn:(a.turn+dx*45+360)%360,tilt:Math.min(60,Math.max(-30,a.tilt-dy*30))}:
              {back:false,position:{x:bound(a.position.x+dx*.2),y:bound(a.position.y+dy*.2)}})
          }}><Icon name={dir}/></button>)}
      </div>
    </div>
    {camera?<><Range name="Rotation" value={a.turn} max={315} step={45} unit="°" set={turn=>set({turn})}/>
      <Range name="Tilt" value={a.tilt} min={-30} max={60} step={30} unit="°" set={tilt=>set({tilt})}/>
      <Range name="Zoom" value={a.zoom} max={10} step={5} set={zoom=>set({zoom})}/></>:
      <><small><Label text="Light settings"/></small>
        <Tabs name="Light settings" options={['Soft','Hard']} value={a.hard?'Hard':'Soft'} select={s=>set({hard:s==='Hard'})}/>
        <Range name="Brightness" value={a.level} min={10} step={10} unit="%" set={level=>set({level})}/>
        <label className="lp-pair"><Label text="Color"/><input type="color" value={a.color} onChange={e=>set({color:e.target.value})}/>{a.color.toUpperCase()}</label>
      </>}
  </>
}

const profiles:Record<string,[number,number]>={'Standard':[30,20],'High Fidelity v2':[55,10],'Text Refine':[85,5],'Art & CG':[60,30],'Low res':[45,65]}
function Upscale({a,set,base}:Controls&{base:HTMLCanvasElement}){
  const [expanded,expand]=useState(true)
  const scales=[1,2,4,8,16]
  return <>
    <h4><Label text="Model"/></h4>
    <label className="lp-select"><select aria-label="Upscale profile" value={a.engine} onChange={e=>set({engine:e.target.value})}>
      {['ByteDance Upscale','Topaz','Topaz Generative'].map(x=><option key={x}>{x}</option>)}</select>
      <small><Label text="Local approximation ·"/> {a.engine==='Topaz'?'General purpose':a.engine==='Topaz Generative'?'Stronger texture':'Smooth enlargement'}</small></label>
    <small><Label text="Scale factor"/></small>
    <Tabs name="Scale factor" options={scales.map(n=>'x'+n)} value={'x'+a.scale} select={s=>set({scale:+s.slice(1)})}
      unavailable={scales.filter(n=>Math.max(base.width,base.height)*n>4096).map(n=>'x'+n)}/>
    <button className="lp-pair" aria-expanded={expanded} onClick={()=>expand(!expanded)}><Label text="Advanced settings"/><Icon name={expanded?'up':'down'}/></button>
    {expanded&&<>
      <small><Label text="Preset"/></small>
      <select aria-label="Preset" value={a.preset} onChange={e=>{const preset=e.target.value,[sharp,denoise]=profiles[preset];set({preset,sharp,denoise})}}>
        {Object.keys(profiles).map(p=><option key={p}>{p}</option>)}</select>
      <Range name="Sharpness" value={a.sharp} set={sharp=>set({sharp})}/>
      <Range name="Denoise" value={a.denoise} set={denoise=>set({denoise})}/>
      <div className="lp-pair"><Label text="Face enhancement"/><Toggle name="Face enhancement" on={a.face} change={()=>set({face:!a.face})}/></div>
      {a.face&&<><Range name="Creativity" unit="%" value={a.creativity} set={creativity=>set({creativity})}/>
        <Range name="Strength" unit="%" value={a.strength} set={strength=>set({strength})}/></>}
    </>}
  </>
}

function Grading({a,set,doc}:Controls&{doc:Project}){
  const [open,expand]=useState<Group>()
  const previous=useRef<Partial<Record<Group,number[]>>>({})
  const [presets,show]=useState(true)
  const [error,warn]=useState('')
  return <>
    <small><Label text="Match reference"/></small>
    <label className="lp-reference"><Icon name="gallery"/>{a.extra[0]?'Replace reference':'Choose a reference image'}
      <input type="file" accept="image/*" onChange={async e=>{
        const file=e.target.files?.[0]
        if(file)try{set({extra:[await openImage(file)]});warn('')}catch{warn('Choose a valid image.')}
      }}/></label>
    {error&&<p role="alert">{error}</p>}
    {a.extra.length>0&&<button onClick={()=>set({extra:[]})}><Label text="Clear reference"/></button>}
    <button className="lp-pair" aria-expanded={presets} onClick={()=>show(!presets)}><Label text="Presets"/><Icon name={presets?'up':'down'}/></button>
    {presets&&<div className="lp-presets">{Object.keys(looks).map((name,i)=>
      <button key={name} aria-pressed={a.preset===name} onClick={()=>set({preset:name,grade:looks[name],grain:name==='16mm Film'?2:1,blend:'Screen'})}>
        <span style={{filter:['none','saturate(1.12)','grayscale(1)','sepia(.4)','brightness(1.18)','saturate(1.6)','contrast(1.4) hue-rotate(-20deg)','sepia(.35) contrast(1.3)','sepia(.85)'][i]}}>
          <Picture data={doc.thumbnail}/></span>{name}
      </button>)}</div>}
    {(Object.keys(groups) as Group[]).map(g=>{
      const values=a.grade[g]??defaultValues(g)
      const update=(v?:number[])=>set({preset:'Custom',grade:{...a.grade,[g]:v}})
      return <div key={g} className="lp-group">
        <div className="lp-pair">
          <button aria-expanded={open===g} onClick={()=>expand(open===g?undefined:g)}><Icon name={open===g?'down':'next'}/>{g}</button>
          <Toggle name={g} on={!!a.grade[g]} change={()=>{
            if(a.grade[g]){previous.current[g]=values;update(undefined);expand(undefined)}
            else{update(previous.current[g]??values);expand(g)}
          }}/>
        </div>
        {open===g&&<>
          {groups[g].map((name,i)=>{
            const [min,max,step]=limits(g,name)
            return <Range key={name} name={name} value={values[i]} min={min} max={max} step={step} set={v=>update(values.map((old,j)=>j===i?v:old))}/>
          })}
          {g==='Bloom'&&<Tabs name="Blend" options={['Screen','Soft Light']} value={a.blend} select={blend=>set({blend})}/>}
          {g==='Film Grain'&&<Tabs name="Size" options={['35mm','16mm','8mm']} value={['35mm','16mm','8mm'][a.grain-1]} select={s=>set({grain:['35mm','16mm','8mm'].indexOf(s)+1})}/>}
        </>}
      </div>
    })}
  </>
}

export function ToolPanel({a,set,base,image,doc,reset,back,close,apply,original,prepare,save,library,saved}:Props){
  const tool=a.tool as keyof typeof tools
  const [scanning,scan]=useState(false)
  const [notice,report]=useState('')
  const [x,y,r,b]=a.frame
  const expand=x<0||y<0||r>1||b>1
  const modified=a.lines?.some(line=>line.original!==line.text)
  const action={layers:'Separate layer',text:modified?'Replace text':'Add text',crop:expand?'Expand canvas':'Crop image',
    upscale:'Upscale',grade:'Apply grading',enhance:'Enhance',angles:'Apply perspective',relight:'Apply light',cut:'Remove background'}[tool]
  const request=tool==='angles'?'Recreate this scene with the camera rotated '+a.turn+'°, tilted '+a.tilt+'°, zoom '+a.zoom+'/10. Preserve the subject and setting.':
    tool==='crop'&&expand?'Extend the photo naturally into the empty border. Preserve the existing pixels and composition.':
    tool==='text'&&modified?'Replace the following text in the original design, preserving typeface, spacing and perspective. '+a.lines?.filter(l=>l.original!==l.text).map(l=>JSON.stringify(l.original)+' → '+JSON.stringify(l.text)).join(', '):
    tool==='enhance'?'Retouch the portrait using '+a.preset.toLowerCase()+' at '+a.level+'% intensity. Keep the identity and lighting.':
    tool==='relight'?'Relight the subject. Use a '+(a.hard?'hard':'soft')+' '+a.color+' light at '+a.level+'% brightness, '+(a.back?'from behind':'from '+Math.round(a.position.x*100)+'% across and '+Math.round(a.position.y*100)+'% down the frame.'):''
  async function detect(){
    scan(true);report('')
    try{
      const lines=await detectText(base)
      if(lines.length)set({lines,text:''})
      else report('No readable lines found. Add text manually or try a higher resolution.')
    }catch{report('Text detection unavailable. Try again or add a line manually.')}
    finally{scan(false)}
  }
  return <div className="lp-panel ly-controls">
    <header>
      <button aria-label="Back to tools" onClick={back}><Icon name="back"/></button>
      <span><Icon name={tool}/></span><h1>{tools[tool]}</h1>
      <a aria-label="Image" title="Create Image" href="/image"><Icon name="gallery"/></a>
      <button aria-label="Close edit app" onClick={close}><Icon name="close"/></button>
    </header>
    <div className="lp-body">
      {tool==='layers'&&<>
        <div className="lp-settings">
          <strong><Label text="Settings"/></strong>
          <h4><Label text="Resolution"/></h4>
          <Tabs name="Resolution" options={['1K','1.5K','2K']} value={a.size/1024+'K'} select={s=>set({size:parseFloat(s)*1024})}/>
          <h4><Label text="Mode"/></h4>
          <Tabs name="Mode" options={['Standard','Fast']} value={a.fast?'Fast':'Standard'} select={s=>set({fast:s==='Fast'})}/>
          <h4><Label text="Layers"/></h4>
          <Range name="Layers" min={3} max={16} value={a.count} set={count=>set({count})}/>
        </div>
        <p><Label text="Separate by"/> {a.fast?'brightness':'color'} <Label text="on this device. Each group becomes an independent layer."/></p>
      </>}
      {tool==='text'&&<>
        {!a.lines?.length?<Guide art="wave"><Label text="Detect the words in your image and edit individual lines. Local replacement works best on plain backgrounds."/></Guide>:
          <><div className="lp-pair"><Label text="Detected lines"/><button onClick={()=>{set({lines:[]});report('')}}><Label text="Clear"/></button></div>
          {a.lines.map((l,i)=><label key={i}>{l.original}
            <input type="text" aria-label={'Line '+(i+1)} value={l.text} onChange={e=>set({lines:a.lines!.map((v,j)=>i===j?{...v,text:e.target.value}:v)})}/></label>)}</>}
        {notice&&<p role="status">{notice}</p>}
        {!a.lines?.length&&<>
          <small><Label text="Add a text layer · Tap the image to position"/></small>
          <input type="text" placeholder="Type your text" aria-label="Text" value={a.text} onChange={e=>set({text:e.target.value})}/>
          <Range name="Text size" value={a.level} min={10} max={200} set={level=>set({level})}/>
          <label className="lp-pair"><Label text="Text color"/><input aria-label="Text color" type="color" value={a.color} onChange={e=>set({color:e.target.value})}/>{a.color.toUpperCase()}</label>
        </>}
      </>}
      {tool==='crop'&&<>
        <Guide art="concrete"><Label text="Drag an edge or corner to crop or extend the frame. New space stays transparent until you fill it."/></Guide>
        <div className="lp-quick">{['Original','1:1','4:5','3:2','9:16','16:9'].map(label=>
          <button key={label} onClick={()=>{
            const [u,v]=label.split(':').map(Number),ratio=label==='Original'?1:u/v*base.height/base.width
            const left=(1-Math.min(1,ratio))/2,top=(1-Math.min(1,1/ratio))/2
            set({frame:[left,top,1-left,1-top]})
          }}>{label}</button>)}</div>
        <Range name="Canvas size" min={20} max={200} unit="%" value={Math.round(100*Math.max(r-x,b-y))} set={v=>{
          const k=(1-v/100)/2;set({frame:[k,k,1-k,1-k]})
        }}/>
      </>}
      {tool==='cut'&&<>
        <Guide art="portrait"><Label text="Pick a background color on the canvas. Adjust the tolerance until the checkerboard surrounds your subject."/></Guide>
        <Range name="Color tolerance" value={a.level} max={440} set={level=>set({level})}/>
      </>}
      {tool==='upscale'&&<Upscale a={a} set={set} base={base}/>}
      {tool==='grade'&&<Grading a={a} set={set} doc={doc}/>}
      {tool==='enhance'&&<>
        <small><Label text="Select enhance type"/></small>
        <div className="lp-skins">{['Soft skin','Realistic skin','Imperfect skin'].map(name=>
          <button key={name} aria-pressed={a.preset===name} onClick={()=>set({preset:name})}>
            <img src="/studies/portrait.webp" alt=""/><span>{name}</span>
          </button>)}</div>
        <Range name="Strength" value={a.level} set={level=>set({level})}/>
      </>}
      {(tool==='angles'||tool==='relight')&&<Orbit a={a} doc={doc} set={set}/>}
    </div>
    <div className="lp-foot">
      {tool==='layers'&&<div className="lp-pair">
        <Picture data={doc.layers.find(l=>l.id===a.target)?.data??doc.thumbnail}/>
        <select aria-label="Change layer" value={a.target??''} onChange={e=>set({target:e.target.value||undefined})}>
          <option value=""><Label text="Visible image"/></option>{doc.layers.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <button aria-label="Clear layer selection" onClick={()=>set({target:undefined})}><Icon name="close"/></button>
      </div>}
      <div className="lp-pair"><small>{tool==='layers'?a.size/1024+'K':image&&image.width+' × '+image.height} <Label text="· Local"/> {tool==='angles'?'2D preview':'preview'}</small>
        <button onClick={()=>{reset();report('')}}><Label text="Reset"/></button>
        {saved?<a role="status" href="/assets?section=enhanced"><Label text="Saved to My renders"/></a>:<button aria-label="Save to My renders" title="Save to My renders" disabled={original} onClick={library}><Icon name="gallery"/></button>}
        <button aria-label="Download PNG" title="Download PNG" disabled={original} onClick={save}><Icon name="download"/></button>
      </div>
      {request&&<button className="lp-ai" disabled={!!doc.pending||original} onClick={()=>prepare(request)}><Label text="Prepare AI edit"/><Icon name="next"/></button>}
      {tool==='text'&&!a.lines?.length&&!a.text&&<button className="ly-primary" disabled={scanning} onClick={()=>void detect()}><Icon name="enhance"/>{scanning?'Detecting…':'Detect text'}</button>}
      {(tool!=='text'||a.text||a.lines?.length)&&<button aria-label="Apply" className="ly-primary" disabled={!image||original||scanning||(tool==='text'&&!modified&&!a.text.trim())}
        onClick={apply}><Icon name={tool}/>{action}</button>}
    </div>
  </div>
}
