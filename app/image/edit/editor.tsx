'use client'
import { useCopy } from '../../i18n'

import {useEffect,useRef,useState,type PointerEvent} from 'react'
import Link from 'next/link'
import {imageTools,type ImageTool} from '../../../lib/image-tools'
import type {NanoRoute} from '../../../lib/nano-routes'
import {useAppearance} from '../../appearance-settings'
import {storeMedia} from '../../assets/media-store'
import {asBlob,composite,layer,openImage,surface,thumbnail,type Project,type Layer} from './projects'
import {preview,tools,type Effect,type Point,type Adjustment} from './effects'
import {separate,download,exportLayers} from './layer-operations'
import {ToolPanel,CropFrame} from './tool-panel'
import {EditPrompt} from './edit-prompt'
import {Icon} from './icons'
import {Picture} from './picture'
import {DrawingTools} from './drawing-tools'
import {AssetPicker} from './asset-picker'
import {bounds,clippedResult,drawShape,outline,regionImage,selection,type Shape,type Mode} from './drawing'
import {importImage} from '../reference-library'
const labels:Partial<Record<Effect,string>>={edit:'Brightness',mangaka:'Dot spacing','face-swap':'Face size'}
const center={x:.5,y:.5}
function settings(tool:Effect):Adjustment{
  const key=tool==='layers'||tool==='cut'
  return {tool,scale:1,level:key?75:tool==='relight'?50:tool==='text'?80:100,
    size:1024,count:8,fast:false,frame:[0,0,1,1],turn:0,tilt:0,zoom:0,
    sharp:30,denoise:20,face:false,strength:80,creativity:0,engine:'Topaz',
    preset:tool==='enhance'?'Soft skin':tool==='grade'?'None':'Standard',
    hard:false,back:false,grade:{},grain:1,blend:'Screen',
    position:key?{x:0,y:0}:center,color:'#ffffff',text:'',extra:[]}
}
type Props={project:Project,initialTool?:ImageTool,owner:string|null,nanoRoute:NanoRoute,save:(p:Project)=>void,warning:string,remove:()=>void,close:()=>void}
export function Editor({project,initialTool,owner,nanoRoute,save,warning,close,remove}:Props) {
  const ui=useCopy()
  useAppearance()
  const [doc,setDoc]=useState(project)
  const latest=useRef(project)
  const [base,setBase]=useState<HTMLCanvasElement>()
  const [image,setImage]=useState<HTMLCanvasElement>()
  const [selected,setSelected]=useState(project.layers.at(-1)!.id)
  const [mode,setMode]=useState<Mode>(initialTool==='inpaint'||initialTool==='canvas'?initialTool:project.region?.kind??(initialTool?'move':'canvas'))
  const [adjust,setAdjust]=useState<Adjustment|undefined>(initialTool&&mode==='move'?settings(initialTool):undefined)
  const [zoom,setZoom]=useState(100)
  const [pan,setPan]=useState({x:0,y:0})
  const [original,setOriginal]=useState(false)
  const [editingText,setEditingText]=useState<Layer>()
  const [brush,setBrush]=useState(8)
  const [color,setColor]=useState('#c297ff')
  const [shape,setShape]=useState<Shape>('rectangle')
  const [holding,hold]=useState(false)
  const [picker,setPicker]=useState<'reference'|'layer'>()
  const [source,setSource]=useState<Point>()
  const [error,setError]=useState('')
  const [saved,setSaved]=useState(false)
  const [busy,lock]=useState(false)
  const [panel,setPanel]=useState(Boolean(initialTool))
  const [menu,setMenu]=useState('')
  const [mask,setMask]=useState<Layer>()
  const [more,setMore]=useState(false)
  const [past,setPast]=useState<Layer[][]>([])
  const [future,setFuture]=useState<Layer[][]>([])
  const cursor=useRef<HTMLSpanElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const cache=useRef(new Map<Blob,HTMLImageElement>())
  const drag=useRef<{action:Mode,id:number,target?:Layer,trail:Point[],start:Point,last:Point,pan:Point,mouse:Point}|undefined>(undefined)
  const active=doc.layers.find(l=>l.id===selected)??doc.layers.at(-1)!
  const tool=adjust?.tool
  const detailed=!!(tool&&tool in tools)
  function patch(changes:Partial<Adjustment>){
    setOriginal(false)
    setAdjust(old=>old?{...old,...changes}:old)
  }
  const title=tool&&(tool in tools?tools[tool as keyof typeof tools]:imageTools.find(t=>t.id===tool)?.name??'Brightness')
  const label=tool&&labels[tool]

  function update(patch:Partial<Project>) {
    const next={...latest.current,...patch,modified:Date.now()}
    latest.current=next
    setDoc(next)
    save(next)
  }
  function reset(){
    setEditingText(undefined);setMenu('');setMask(undefined)
    setAdjust(undefined);setMode('move');setOriginal(false);setSource(undefined);setMore(false);setError('')
  }
  function change(layers:Layer[],focus=layers.at(-1)!.id,record=true){
    if(record){setPast(p=>[...p.slice(-19),doc.layers]);setFuture([])}
    reset()
    setSelected(focus)
    update({layers,region:undefined})
  }
  function undo(redo=false){
    const from=redo?future:past
    if(!from.length)return
    if(redo){setPast([...past,doc.layers]);setFuture(future.slice(0,-1))}
    else {setFuture([...future,doc.layers]);setPast(past.slice(0,-1))}
    change(from.at(-1)!,undefined,false)
  }
  useEffect(()=>{
    let live=true
    const layers=doc.layers
    async function render(){
      const images=new Map<Blob,HTMLImageElement>()
      for(const l of layers){
        images.set(l.data,cache.current.get(l.data)??await openImage(l.data))
        if(!live)return
      }
      cache.current=images
      const result=composite(layers,images)
      setBase(result)
      if(layers!==project.layers){
        const thumb=await thumbnail(result)
        if(live)update({thumbnail:thumb})
      }
    }
    void render().catch(()=>{if(live)setError(ui("Could not render a layer."))})
    return ()=>{live=false}
  },[doc.layers])
  useEffect(()=>{
    if(!base||!canvas.current)return
    const c=canvas.current
    let result=adjust?preview(base,adjust):base
    if(adjust?.tool==='text'&&!adjust.lines?.length){
      const combined=surface(base.width,base.height)
      const ctx=combined.getContext('2d')!
      ctx.drawImage(editingText?composite(doc.layers.filter(l=>l!==editingText),cache.current):base,0,0)
      ctx.globalAlpha=editingText?.opacity??1
      ctx.drawImage(result,0,0)
      result=combined
    }
    let shown=result
    if(adjust?.tool==='crop'){
      const [x,y,r,b]=adjust.frame
      const w=Math.max(1,r)-Math.min(x,0),h=Math.max(1,b)-Math.min(y,0)
      const k=Math.min(1,4096/Math.max(w*base.width,h*base.height))
      shown=surface(base.width*w*k,base.height*h*k)
      shown.getContext('2d')!.drawImage(base,Math.max(0,-x)*base.width*k,Math.max(0,-y)*base.height*k,base.width*k,base.height*k)
    }
    if(adjust?.tool==='layers'&&adjust.target){
      const target=doc.layers.find(l=>l.id===adjust.target)
      if(target)shown=composite([{...target,hidden:false,x:0,y:0,opacity:1}],cache.current)
      result=shown
    }
    c.width=shown.width;c.height=shown.height
    c.style.setProperty('--ratio',String(shown.width/shown.height))
    c.getContext('2d')!.drawImage(shown,0,0)
    if(doc.region&&!adjust)outline(c,doc.region)
    setImage(result)
    setSaved(false)
  },[base,adjust,mode,editingText,doc.region])
  function choose(tool:Effect){
    if(doc.region)update({region:undefined})
    reset()
    if(tool==='canvas'||tool==='inpaint')setMode(tool)
    else setAdjust({...settings(tool),target:tool==='layers'&&doc.layers.length===1?active.id:undefined})
  }
  function reviseText(){
    if(!active.textStyle)return
    reset()
    const {position,color,level}=active.textStyle
    setEditingText(active)
    setAdjust({...settings('text'),color,level,text:active.textStyle.content??active.name,position:{x:position.x+active.x,y:position.y+active.y}})
  }
  async function apply(){
    if(!adjust||!base||!image)return
    lock(true)
    try{
      const layers=[...doc.layers]
      if(tool==='layers'){
        const parts=await separate(image,adjust.count,adjust.size,adjust.fast)
        if(adjust.target&&layers.length>1){
          const index=layers.findIndex(l=>l.id===adjust.target),old=layers[index]
          const positioned=parts.map((p,i)=>({...p,x:old.x,y:old.y,opacity:old.opacity,replace:!!old.replace&&!i}))
          layers.splice(index,1,{...old,hidden:true},...positioned)
          change(layers,positioned.at(-1)!.id)
          setPanel(false)
          return
        }else{
          for(let i=0;i<layers.length;i++)layers[i]={...layers[i],hidden:true}
          layers.push(...parts)
        }
      }else if(tool==='text'&&!adjust.lines?.length){
        const {text,level,color,position}=adjust
        const entry={...layer(await asBlob(preview(base,adjust)),text),textStyle:{level,color,position}}
        if(editingText)layers.splice(layers.indexOf(editingText),1)
        layers.push({...entry,opacity:editingText?.opacity??1})
      }else layers.push(layer(await asBlob(image),title||'Adjustment',true))
      change(layers)
      setPanel(false)
    }catch(e){setError(e instanceof Error?e.message:'Could not apply this edit.')}finally{lock(false)}
  }
  async function addLayer(file:Blob,name:string){
    const img=await openImage(file)
    if(!base)throw Error('The canvas is still loading.')
    const scale=Math.min(base.width/img.width,base.height/img.height)
    const c=surface(base.width,base.height)
    const w=img.width*scale,h=img.height*scale
    c.getContext('2d')!.drawImage(img,(c.width-w)/2,(c.height-h)/2,w,h)
    change([...doc.layers,layer(await asBlob(c),name)])
    setPanel(false)
  }

  const stroke=useRef<HTMLCanvasElement|null>(null)
  function pickMode(id:Mode){
    reset()
    if(doc.region)update({region:undefined})
    setMode(id)
  }
  async function extract(){
    if(!base||!doc.region)return
    lock(true)
    try{
      const data=await clippedResult(await asBlob(regionImage(base,doc.region)),doc.region,base)
      change([...doc.layers,layer(data,'Selection')])
    }catch{setError('Could not copy the selection.')}finally{lock(false)}
  }
  async function paintLayer(target:HTMLCanvasElement,name:string,replace=false){
    lock(true)
    try{
      change([...doc.layers,layer(await asBlob(target),name,replace)])
      setMode(mode);setSource(source)
    }catch{setError('Could not save this stroke.')}finally{lock(false)}
  }
  function brushCursor(e:PointerEvent<HTMLCanvasElement>){
    const ring=cursor.current
    if(!ring||e.pointerType==='touch')return
    const box=e.currentTarget.getBoundingClientRect()
    ring.style.width=Math.max(4,brush*box.width/e.currentTarget.width)+'px'
    ring.style.left=e.clientX+'px'
    ring.style.top=e.clientY+'px'
    ring.hidden=false
  }
  function pointer(e:PointerEvent<HTMLCanvasElement>,phase:'start'|'move'|'end'){
    const c=e.currentTarget,ctx=c.getContext('2d')!
    if(phase==='move')brushCursor(e)
    if(!base||!image||busy||doc.pending||original||!cache.current.has(active.data))return
    const rect=c.getBoundingClientRect()
    const pt={x:(e.clientX-rect.left)*c.width/rect.width,y:(e.clientY-rect.top)*c.height/rect.height}
    if(phase==='start'){
      if(drag.current||e.button>1)return
      const action=holding||e.button===1?'pan':mode
      if(action==='inpaint'&&!source){setSource(pt);return}
      c.setPointerCapture(e.pointerId)
      drag.current={id:e.pointerId,action,start:pt,last:pt,pan,mouse:{x:e.clientX,y:e.clientY},trail:[pt]}
      if(action==='canvas'||action==='shapes')stroke.current=surface(c.width,c.height)
    }
    const d=drag.current
    if(!d||d.id!==e.pointerId)return
    if(phase==='end')drag.current=undefined
    const dx=pt.x-d.start.x,dy=pt.y-d.start.y
    if(d.action==='pan'){setPan({x:d.pan.x+e.clientX-d.mouse.x,y:d.pan.y+e.clientY-d.mouse.y});return}
    if(adjust){
      if(['cut','text','relight','face-swap'].includes(adjust.tool)){
        const clamp=(n:number)=>Math.max(0,Math.min(1,n))
        setAdjust({...adjust,back:false,position:{x:clamp(pt.x/c.width),y:clamp(pt.y/c.height)}})
      }
      return
    }
    if(d.action==='eraser'){
      const target=mask??active
      if(target.hidden){setError('Show the layer before erasing.');return}
      const m=cache.current.get(target.data)!
      if(phase==='start'){
        const scale=Math.min(1,4096/Math.max(m.width,m.height))
        stroke.current=surface(m.width*scale,m.height*scale)
      }
      const temp=stroke.current!,paint=temp.getContext('2d')!
      if(phase==='start')paint.drawImage(m,0,0,temp.width,temp.height)
      paint.globalCompositeOperation='destination-out'
      const px=(pt.x/c.width-target.x)*temp.width,py=(pt.y/c.height-target.y)*temp.height
      paint.lineCap='round';paint.lineWidth=brush*temp.width/c.width
      paint.beginPath();paint.moveTo((d.last.x/c.width-target.x)*temp.width,(d.last.y/c.height-target.y)*temp.height)
      paint.lineTo(px,py);paint.stroke()
      paint.beginPath();paint.arc(px,py,paint.lineWidth/2,0,Math.PI*2);paint.fill()
      d.last=pt
      const inputs=new Map<Blob,HTMLImageElement|HTMLCanvasElement>(cache.current)
      const marker=new Blob()
      inputs.set(marker,temp)
      ctx.clearRect(0,0,c.width,c.height)
      ctx.drawImage(composite(doc.layers.map(l=>l===target?{...l,data:marker}:l),inputs),0,0)
      if(phase==='end'){
        lock(true)
        void asBlob(temp).then(blob=>{
          const next={...target,data:blob,unmasked:target.unmasked??target.data}
          change(doc.layers.map(l=>l===target?next:l),target.id)
          setMode('eraser');if(mask)setMask(next)
        }).catch(()=>setError('Could not save mask.')).finally(()=>lock(false))
      }
      return
    }
    if(d.action==='move'){
      if(phase==='start'){
        const sample=surface(1,1).getContext('2d')!
        for(const l of [...doc.layers].reverse()){
          if(l.hidden||!l.opacity)continue
          const img=cache.current.get(l.data)!
          sample.clearRect(0,0,1,1)
          sample.drawImage(img,Math.floor((pt.x/c.width-l.x)*img.width),Math.floor((pt.y/c.height-l.y)*img.height),1,1,0,0,1,1)
          if(sample.getImageData(0,0,1,1).data[3]>8){d.target=l;setSelected(l.id);break}
          if(l.replace)break
        }
        return
      }
      const target=d.target
      if(!target)return
      const layers=doc.layers.map(l=>l===target?{...l,x:l.x+dx/c.width,y:l.y+dy/c.height}:l)
      if(phase==='end'){if(dx||dy)change(layers,target.id);return}
      ctx.clearRect(0,0,c.width,c.height)
      ctx.drawImage(composite(layers,cache.current),0,0)
      return
    }
    if(d.action==='select'||d.action==='ellipse'||d.action==='lasso'){
      if(phase==='start'&&doc.region)update({region:undefined})
      if(d.action==='lasso'&&Math.hypot(pt.x-d.last.x,pt.y-d.last.y)>.75)d.trail.push(pt)
      const region=selection(d.action,d.start,pt,d.trail,c.width,c.height)
      ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(base,0,0)
      if(phase==='end'){
        const box=bounds(region,c.width,c.height)
        if(box.width<3||box.height<3||region.points.length<3)return
        if(d.action==='lasso'){
          const area=region.points.reduce((sum,p,i,pts)=>{
            const q=pts[(i+1)%pts.length]
            return sum+p.x*q.y-q.x*p.y
          },0)
          if(Math.abs(area)*c.width*c.height<6)return
        }
        update({region})
        document.querySelector<HTMLInputElement>('.ly-input input')?.focus({preventScroll:true})
      }
      outline(c,region)
    }else if(d.action==='inpaint'&&source){
      ctx.save()
      ctx.beginPath();ctx.arc(pt.x,pt.y,brush/2,0,Math.PI*2);ctx.clip()
      ctx.drawImage(base,d.start.x-source.x,d.start.y-source.y)
      ctx.restore()
      if(phase==='end')void paintLayer(c,'Inpaint',true)
    }else{
      const temp=stroke.current!,paint=temp.getContext('2d')!
      paint.strokeStyle=color;paint.fillStyle=color;paint.lineWidth=brush;paint.lineCap='round';paint.lineJoin='round'
      if(d.action==='shapes'){
        paint.clearRect(0,0,c.width,c.height)
        drawShape(paint,shape,d.start,pt)
      }else{
        paint.beginPath();paint.moveTo(d.last.x,d.last.y);paint.lineTo(pt.x,pt.y);paint.stroke()
        paint.beginPath();paint.arc(pt.x,pt.y,brush/2,0,Math.PI*2);paint.fill()
      }
      ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(base,0,0);ctx.drawImage(temp,0,0)
      if(phase==='end'&&(d.action!=='shapes'||dx||dy))void paintLayer(temp,d.action==='shapes'?shape[0].toUpperCase()+shape.slice(1):'Pen')
    }
    d.last=pt
  }

  async function output(library=false){
    if(!image)return
    try{
      const blob=await asBlob(image)
      const kind=tool??'edit'
      if(library){
        await storeMedia(owner,[{id:crypto.randomUUID(),date:new Date().toISOString(),name:'Esquisse '+kind+'.png',type:'image',enhanced:true,blob}])
        setSaved(true)
      }else{
        download(blob,'esquisse-'+kind+'.png')
      }
    }catch{setError('Export failed. Try downloading the image again.')}
  }
  async function archive(crop:boolean){
    if(!image)return
    setMenu('');lock(true)
    try{await exportLayers(doc.layers,image.width,image.height,crop)}
    catch{setError('Could not export the layers.')}
    finally{lock(false)}
  }
  async function downloadLayer(l:Layer){
    setMenu('')
    try{
      const img=await openImage(l.data),c=surface(img.width,img.height)
      c.getContext('2d')!.drawImage(img,0,0)
      download(await asBlob(c),l.name+'.png')
    }catch{setError('Could not download this layer.')}
  }
  function toggleMenu(key:string){
    setMore(false);setMenu(menu===key?'':key)
  }
  function reorder(by:number){
    const next=doc.layers.slice(),i=next.indexOf(active)
    next.splice(i,1)
    next.splice(i+by,0,active)
    change(next,active.id)
  }
  return <main className="ly-editor" data-panel={panel}>
    <div className="ly-blur"><Picture data={doc.thumbnail}/></div>
    <div className="ly-work">
      <div className="ly-compare">
        <button aria-pressed={original} onClick={()=>setOriginal(true)}>{ui("Original")}</button>
        <button aria-pressed={!original} onClick={()=>setOriginal(false)}>{ui("Edited")}</button>
      </div>
      <button className="ly-open" aria-label={ui("Edit tools")} onClick={()=>setPanel(true)}><Icon name="layers"/></button>
      <button className="ly-base" title={ui("View original")} onClick={()=>setOriginal(!original)}><Picture data={doc.layers[0].data}/></button>
      {!original&&!holding&&!adjust&&['canvas','inpaint','eraser'].includes(mode)&&
        <span ref={cursor} hidden className="ly-cursor" style={{borderColor:mode==='canvas'?color:'#fff'}}/>}
      <div className="ly-art" data-mode={holding?'pan':mode}>
        <div style={{transform:'translate('+pan.x+'px,'+pan.y+'px) scale('+zoom/100+')'}}>
          {original&&<Picture data={doc.layers[0].unmasked??doc.layers[0].data}/>}
          <div className={tool==='crop'&&!original?'lp-crop-view':'lp-pass'} style={tool==='crop'&&!original&&base&&adjust?{
            '--crop-ratio':base.width*(Math.max(1,adjust.frame[2])-Math.min(0,adjust.frame[0]))/(base.height*(Math.max(1,adjust.frame[3])-Math.min(0,adjust.frame[1])))
          } as React.CSSProperties:undefined}>
          <canvas hidden={original} aria-label={ui("Image preview")} ref={canvas}
            onPointerLeave={()=>{if(cursor.current)cursor.current.hidden=true}}
            onPointerDown={e=>pointer(e,'start')} onPointerMove={e=>pointer(e,'move')} onPointerUp={e=>pointer(e,'end')}
            onPointerCancel={()=>{drag.current=undefined;if(image&&canvas.current){
              const ctx=canvas.current.getContext('2d')!
              ctx.clearRect(0,0,image.width,image.height);ctx.drawImage(image,0,0)
              if(doc.region)outline(canvas.current,doc.region)
            }}}/>
          {tool==='crop'&&!original&&adjust&&<CropFrame a={adjust} set={patch}/>}
          </div>
        </div>
      </div>
      <div className="ly-zoom">
        <button aria-label={ui("Zoom out")} onClick={()=>setZoom(Math.max(25,zoom-25))}><Icon name="minus"/></button>
        <button title={ui("Reset zoom and position")} onClick={()=>{setZoom(100);setPan({x:0,y:0})}}>{zoom}%</button>
        <button aria-label={ui("Zoom in")} onClick={()=>setZoom(Math.min(400,zoom+25))}><Icon name="plus"/></button>
      </div>
      <div className="ly-dock">
        {mask&&<p>{ui("Mask ·")} {mask.name}　<button onClick={reset}>{ui("Done")}</button></p>}
        {(error||warning)&&<p role="alert">{error||warning}</p>}
        <DrawingTools mode={mode} choose={pickMode} brush={brush} size={setBrush} color={color} ink={setColor} shape={shape} setShape={setShape}
          undo={undo} past={!!past.length} future={!!future.length} masked={!!mask} source={!!source} clearSource={()=>setSource(undefined)}
          hold={hold} disabled={busy||!!doc.pending} hidden={detailed} hasRegion={!!doc.region} clear={()=>update({region:undefined})} extract={()=>void extract()}/>
        <EditPrompt model={doc.model} prompt={doc.prompt} pending={doc.pending} nanoRoute={nanoRoute} update={update} owner={owner}
          canvas={original?null:image??null} lock={lock} busy={busy} add={()=>setPicker('reference')} references={doc.references??[]} region={doc.region}
          result={async(blob,name,prompt)=>{
            await openImage(blob)
            const data=doc.region&&base?await clippedResult(blob,doc.region,base):blob
            change([...doc.layers,{...layer(data,name,!doc.region),prompt}])
            update({prompt:'',pending:undefined,references:[]})
          }}/>
      </div>
    </div>
    {picker&&<AssetPicker owner={owner} selected={picker==='reference'?doc.references?.map(r=>r.sourceId??r.id)??[]:[]}
      close={()=>setPicker(undefined)} pick={async(blob,name,id)=>{
        if(picker==='layer')await addLayer(blob,name)
        else{
          const ref=await importImage(blob,name)
          update({references:[...doc.references??[],{...ref,sourceId:id}]})
        }
      }}/>}
    {panel&&<button aria-label={ui("Hide tools")} className="ly-scrim" onClick={()=>setPanel(false)}/>}
    <aside className="ly-side" inert={busy||!!doc.pending} aria-busy={busy}>
      {detailed&&adjust&&base?<ToolPanel key={tool} a={adjust} set={patch} doc={doc} base={base} image={image} original={original}
        reset={()=>{setOriginal(false);setAdjust(settings(adjust.tool))}} back={reset} close={()=>{reset();setPanel(false)}}
        apply={()=>void apply()} saved={saved} library={()=>void output(true)} save={()=>void output()} prepare={prompt=>{
          if(doc.prompt.trim()&&!window.confirm(ui("Replace the current prompt with this edit instruction?")))return
          if(adjust.tool==='crop'&&image){
            lock(true)
            void asBlob(image).then(blob=>{change([...doc.layers,layer(blob,'Expanded canvas',true)]);update({prompt});setPanel(false)})
              .catch(()=>setError(ui("Could not expand the canvas."))).finally(()=>lock(false))
          }else{reset();update({prompt});setPanel(false)}
        }}/>:<>
      <header><Link prefetch className="ly-mark" href="/image" aria-label={ui("Image")}><Icon name="layers"/>Esquisse Layers</Link>
        <button className="ly-hide" onClick={()=>setPanel(false)}>{ui("Done")}</button>
        <button title={ui("My projects")} aria-label={ui("Close editor")} onClick={close}><Icon name="close"/></button>
      </header>
      <div className="ly-scroll">
        <section>
          {adjust&&tool?<div className="ly-controls">
            <h1><button aria-label={ui("Back to tools")} onClick={reset}><Icon name="back"/></button>{title}</h1>
            {(tool==='moodboard'||tool==='face-swap')&&<label>{tool==='face-swap'?ui("Cropped face"):ui("Reference images")}
              <input type="file" accept="image/*" multiple={tool==='moodboard'} onChange={async e=>{
                try{const extra=await Promise.all(Array.from(e.target.files??[]).map(openImage));setAdjust({...adjust,extra})}
                catch{setError(ui("Could not read the file."))}
              }}/></label>}
            {label&&<label>{label} · {adjust.level}<input aria-label={label} type="range" min={tool==='crop'?20:0} max={200}
              value={adjust.level} onChange={e=>setAdjust({...adjust,level:+e.target.value})}/></label>}
            {image&&<small>{image.width} × {image.height} {ui("px · Local preview")}</small>}
            <button className="ly-primary" onClick={()=>void apply()} disabled={!image||(['moodboard','face-swap'].includes(tool)&&!adjust.extra.length)}>{ui("Apply")}</button>
          </div>:<>
            <h2><Icon name="enhance"/>{ui("Edit Image")}</h2>
            {(Object.keys(tools) as (keyof typeof tools)[]).map((id,i)=><button key={id} className="ly-row" onClick={()=>choose(id)}>
              <Icon name={id}/>{tools[id]}{i<3&&<small>{ui("New")}</small>}<Icon name="next"/>
            </button>)}
          </>}
        </section>
        <section>
          <h2><Icon name="layers"/>{ui("Layers")}<button aria-label={ui("New layer")} aria-expanded={menu==='add'} onClick={()=>toggleMenu('add')}><Icon name="plus"/></button></h2>
          {menu==='add'&&<div className="lp-menu">
            <button onClick={()=>{setMenu('');setPanel(false);document.querySelector<HTMLInputElement>('.ly-input input')?.focus()}}>{ui("Generate layer")}</button>
            <button onClick={()=>{setMenu('');setPicker('layer')}}>{ui("Choose asset")}</button>
          </div>}
          {doc.layers.slice().reverse().map(l=><div key={l.id}><div className="ly-layer" data-hidden={!!l.hidden} data-active={l===active}>
            <button aria-pressed={l===active} title={l.prompt||l.name} onClick={()=>{reset();setSelected(l.id)}}>
              <Picture data={l.data}/><span>{l.name}</span>
            </button>
            <button aria-label={(l.hidden?'Show ':'Hide ')+l.name} onClick={()=>change(doc.layers.map(x=>x===l?{...l,hidden:!l.hidden}:x),l.id)}>
              <Icon name={l.hidden?'hidden':'eye'}/>
            </button>
            <button aria-label={'Layer actions '+l.name} aria-expanded={menu===l.id} onClick={()=>{setSelected(l.id);toggleMenu(l.id)}}><Icon name="more"/></button>
          </div>
          {menu===l.id&&<div className="lp-menu">
            <button disabled={l.hidden} onClick={()=>{pickMode('eraser');setMask(l);setPanel(false)}}>{ui("Add mask")}</button>
            {l.unmasked&&<button onClick={()=>change(doc.layers.map(row=>l===row?{...l,data:l.unmasked!,unmasked:undefined}:row),l.id)}>{ui("Remove mask")}</button>}
            <button onClick={()=>change([...doc.layers,{...l,id:crypto.randomUUID(),name:l.name+' copy',replace:false}])}>{ui("Duplicate")}</button>
            <button onClick={()=>{
              const name=window.prompt('Rename layer',l.name)?.trim().slice(0,100)
              if(name)change(doc.layers.map(x=>x===l?{...l,name,textStyle:l.textStyle?{...l.textStyle,content:l.textStyle.content??l.name}:undefined}:x),l.id)
            }}>{ui("Rename")}</button>
            <button onClick={()=>void downloadLayer(l)}>{ui("Download layer")}</button>
            {l!==doc.layers[0]&&<button onClick={()=>change(doc.layers.filter(x=>x!==l))}>{ui("Delete")}</button>}
          </div>}</div>)}
          {active!==doc.layers[0]&&<div className="ly-layer-actions">
            {active.textStyle&&<button aria-label={ui("Edit text layer")} title={ui("Edit text layer")} onClick={reviseText}><Icon name="text"/></button>}
            <input aria-label={ui("Layer opacity")} type="range" min="0" max="100" value={Math.round(active.opacity*100)}
              onChange={e=>change(doc.layers.map(l=>l===active?{...l,opacity:+e.target.value/100}:l),active.id)}/>
            <button aria-label={ui("Move up")} disabled={active===doc.layers.at(-1)} onClick={()=>reorder(1)}><Icon name="up"/></button>
            <button aria-label={ui("Move down")} disabled={active===doc.layers[1]} onClick={()=>reorder(-1)}><Icon name="down"/></button>
            <button aria-label={ui("Delete layer")} onClick={()=>change(doc.layers.filter(l=>l!==active))}><Icon name="remove"/></button>
          </div>}
        </section>
      </div>
      <footer>
        {menu==='downloads'&&<div className="ly-extra">
          <button onClick={()=>void archive(true)}>{ui("Cropped layers .zip")}</button>
          <button onClick={()=>void archive(false)}>{ui("Positioned layers .zip")}</button>
          <button onClick={()=>{setMenu('');void output()}}>Image .png</button>
        </div>}
        {more&&<div className="ly-extra">
          <input aria-label={ui("Project name")} value={doc.name} maxLength={70} onChange={e=>update({name:e.target.value})} onBlur={()=>{if(!doc.name.trim())update({name:'Untitled project'})}}/>
          <button onClick={()=>choose('edit')}>{ui("Brightness")}</button>
          {(['moodboard','mangaka'] as const).map(id=><button key={id} onClick={()=>choose(id)}>{imageTools.find(t=>t.id===id)?.name}</button>)}
          <button onClick={()=>choose('face-swap')}>{ui("Manual face overlay")}</button>
          <button disabled={busy||!!warning} onClick={()=>location.assign('/image/face-swap?project='+doc.id)}>{ui("Face Swap")}</button>
          <button onClick={close}>{ui("Back to projects")}</button>
          <button onClick={remove}>{ui("Delete project")}</button>
        </div>}
        {saved?<a role="status" href="/assets?section=enhanced">{ui("Saved to My renders")}</a>:
          <button className="ly-save" disabled={!image||original} onClick={()=>void output(true)}>{ui("Save to My renders")}</button>}
        <div>
          <button aria-label={ui("Download PNG")} disabled={!image||original} onClick={()=>void output()}><Icon name="download"/>{ui("Download")}</button>
          <button aria-label={ui("Download options")} aria-expanded={menu==='downloads'} onClick={()=>toggleMenu('downloads')}><Icon name="down"/></button>
          <button aria-label={ui("Favorite")} aria-pressed={doc.favorite} onClick={()=>update({favorite:!doc.favorite})}><Icon name="heart"/></button>
          <button aria-label={ui("More options")} aria-expanded={more} onClick={()=>{setMenu('');setMore(!more)}}><Icon name="more"/></button>
        </div>
      </footer>
      </>}
    </aside>
  </main>
}
