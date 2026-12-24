'use client'
import { Label, useCopy } from '../i18n'

import {useEffect,useRef,useState,type PointerEvent as Pointer,type ComponentProps} from 'react'
import {Icon} from '../image/edit/icons'
import {AssetPicker} from '../image/edit/asset-picker'
import {storeMedia} from '../assets/media-store'
import {Media} from './canvas-app'
import {boards,card,models,uid,related,download,bounds,type Board,type Owner,type View,type Point,type Kind,type Card} from './board'
import {inputs} from './draft'
import {AddNode} from './add-node'
import {Assistant} from './assistant'
import {DataTable,Translate,ChangeVoice,Voiceover} from './node-tools'
import './nodes.css'

const names:Record<Kind,string>={prompt:'Prompt',media:'Upload media',image:'Image',video:'Video',text:'Text',page:'Page',note:'Sticky note',heart:'Sticker',shape:'Shape',comment:'Comment',ink:'Pen',
  table:'Table',voice:'Change Voice',voiceover:'Voiceover',translate:'Translate',assistant:'LLM Assistant'}
const extra={
  chat:'M5 18 2 21l1-6C-1 6 8 1 16 4s8 13-1 15q-6 2-10-1Z',
  page:'M4 3h16v18H4zM4 9h16M11 9v12',note:'M3 3h18v12l-6 6H3zM15 21v-6h6',
  map:'M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2zM9 3v15M15 6v15',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  share:'M3 18q1-10 11-10V3l8 9-8 8v-5q-7-2-11 3z',copy:'M9 9h12v12H9zM5 15H3V3h12v2',
  video:'M3 6h12v12H3zM15 10l6-4v12l-6-4',spark:'M10 3q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9M19 2v6m-3-3h6'
}
type SymbolName=keyof typeof extra|ComponentProps<typeof Icon>['name']
const symbols:Record<Kind,SymbolName>={prompt:'chat',image:'gallery',video:'video',media:'cloud',text:'text',comment:'chat',note:'note',page:'page',shape:'rectangle',ink:'canvas',heart:'heart',
  table:'page',voice:'line',voiceover:'chat',translate:'text',assistant:'spark'}
function Glyph({name}:{name:SymbolName}){
  if(name in extra)return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={extra[name as keyof typeof extra]}/></svg>
  return <Icon name={name as ComponentProps<typeof Icon>['name']}/>
}
function Btn({icon,label,action,on,disabled}:{icon:SymbolName,label:string,action:()=>void,on?:boolean,disabled?:boolean}){
  return <button aria-pressed={on} title={label} aria-label={label} disabled={disabled} onClick={action}><Glyph name={icon}/></button>
}
function curve(a:Point,b:Point){
  const d=Math.max(52,Math.abs(a.x-b.x)*.5)
  return 'M'+a.x+' '+a.y+' C'+(a.x+d)+' '+a.y+' '+(b.x-d)+' '+b.y+' '+b.x+' '+b.y
}
const port=(n:Card,end=false)=>({x:n.x+(end?0:n.w),y:n.y+n.h/2})
const center=()=>({x:innerWidth/2,y:innerHeight/2-12})
function viewFor(nodes:Card[],max=1){
  const c=center()
  if(!nodes.length)return {...c,z:1}
  const b=bounds(nodes)
  const z=Math.max(.08,Math.min(max,(innerWidth-74)/b.w,(innerHeight-190)/b.h))
  return {x:c.x-(b.x+b.w/2)*z,y:c.y-(b.y+b.h/2)*z,z}
}
const world=(p:Point,v:View)=>({x:(p.x-v.x)/v.z,y:(p.y-v.y)/v.z})
const point=(e:{clientX:number,clientY:number})=>({x:e.clientX,y:e.clientY})
const clamp=(z:number)=>Math.max(.08,Math.min(3,z))
function zoom(v:View,factor:number,p=center()){
  const z=clamp(v.z*factor)
  const mouse=world(p,v)
  return {z,x:p.x-mouse.x*z,y:p.y-mouse.y*z}
}
type Gesture={mode:'pan'|'move'|'wire'|'resize'|'pen'|'box',start:Point,view:View,base:Board,ids:string[],path?:Point[]}
type Panel='add'|'find'|'name'|'chat'|'share'|'map'|'agent'|''
export default function Editor({board,initial,owner}:{board:Board,initial:string,owner:Owner}){
  const ui=useCopy()
  const [b,set]=useState(board)
  const [page,go]=useState('')
  const nodes=b.nodes.filter(n=>n.parent===page)
  const parent=b.nodes.find(n=>n.id===page)
  const [v,view]=useState(()=>viewFor(nodes))
  const [tool,choose]=useState<'select'|'pan'|'pen'>('select')
  const [ids,select]=useState<string[]>([])
  const [panel,show]=useState<Panel>('')
  const [query,search]=useState('')
  const [picker,pick]=useState(false)
  const [message,typeMessage]=useState('')
  const [draft,say]=useState('')
  const [color,tint]=useState('#c195ff')
  const [stroke,width]=useState(4)
  const [saving,status]=useState('Saved locally')
  const [error,warn]=useState('')
  const [tip,hover]=useState<Point>()
  const [link,connect]=useState('')
  const [spot,place]=useState<Point>()
  const graph=useRef<HTMLDivElement>(null)
  const upload=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    const input=upload.current!
    const cancel=()=>place(undefined)
    input.addEventListener('cancel',cancel)
    return ()=>input.removeEventListener('cancel',cancel)
  },[])
  const drag=useRef<Gesture|null>(null)
  const space=useRef(false)
  const undo=useRef<Board[]>([]),redo=useRef<Board[]>([])
  const last=useRef({key:'',time:0})
  const pending=useRef(Promise.resolve())
  const revision=useRef(0)
  const stash=useRef<Board|null>(null)
  const active=nodes.filter(n=>ids.includes(n.id))
  const single=active.length===1?active[0]:null
  const byId=new Map(nodes.map(n=>[n.id,n]))
  const origin=byId.get(link)
  const gesture=drag.current
  const box=gesture?.mode==='box'&&tip?world(gesture.start,gesture.view):null
  const rect=box&&tip?{x:Math.min(box.x,tip.x),y:Math.min(box.y,tip.y),w:Math.abs(tip.x-box.x),h:Math.abs(tip.y-box.y)}:null
  function toggle(p:Panel){
    show(panel===p?'':p);place(undefined);connect('');search('')
  }
  function save(next:Board){
    const value={...next,modified:Date.now()}
    const num=++revision.current
    set(value);status('Saving…')
    pending.current=pending.current.then(()=>boards(owner,value)).then(()=>{
      if(num===revision.current)status('Saved locally')
    }).catch(()=>{status('Save failed');warn('Browser storage unavailable. Export your board from Share.')})
  }
  function edit(next:Board,key='',prev=b){
    if(!key||key!==last.current.key||Date.now()-last.current.time>650){
      undo.current=[...undo.current.slice(-59),prev]
    }
    last.current={key,time:Date.now()}
    redo.current=[]
    save(next)
  }
  function history(back:boolean){
    const next=(back?undo:redo).current.pop()
    if(!next)return
    ;(back?redo:undo).current.push(b)
    last.current.key=''
    if(page&&!next.nodes.some(n=>n.id===page))go('')
    select([]);connect('');save(next)
  }
  function patch(id:string,change:Partial<Card>,group=''){
    edit({...b,nodes:b.nodes.map(n=>n.id===id?{...n,...change}:n)},group)
  }
  function enter(id:string){
    go(id);view(viewFor(b.nodes.filter(n=>n.parent===id)));select([]);show('');connect('');choose('select')
  }
  function insert(created:Card[],edges:Board['edges']=[]){
    edit({...b,nodes:[...b.nodes,...created],edges:[...b.edges,...edges]})
    select(created.filter(n=>n.parent===page).map(n=>n.id));show('');place(undefined);choose('select');connect('')
  }
  function add(kind:Kind,props:Partial<Card>={},at=spot){
    if(kind==='media'&&!props.blob){pick(true);show('');return}
    const p=at??world(center(),v)
    const n={...card(kind,p.x,p.y,page),...props}
    if(!at){
      n.x-=n.w/2;n.y-=n.h/2
      if(single&&kind!=='comment'){
        n.x=single.x+single.w+85;n.y=single.y+(single.h-n.h)/2
      }
      const overlaps=()=>nodes.filter(r=>n.x+n.w+30>r.x&&n.x<r.x+r.w+30&&n.y+n.h+50>r.y&&n.y<r.y+r.h+50)
      const collisions=overlaps()
      if(collisions.length&&!single)n.x=Math.min(...collisions.map(r=>r.x))-n.w-85
      while(overlaps().length)n.y=Math.max(...overlaps().map(r=>r.y+r.h))+64
      if((n.x+n.w)*v.z+v.x>innerWidth-12||(n.y+n.h)*v.z+v.y>innerHeight-80||n.x*v.z+v.x<8||n.y*v.z+v.y<65)view(viewFor(single?[single,n]:[n]))
    }
    const auto=single&&['image','video','voiceover','voice','translate','assistant'].includes(kind)&&!at
    insert([n],auto?[{from:single.id,to:n.id}]:[])
    if(['prompt','text','note','comment'].includes(kind))requestAnimationFrame(()=>document.getElementById(n.id)?.focus())
  }
  function remove(){
    const gone=related(b,ids,'children')
    edit({...b,nodes:b.nodes.filter(n=>!gone.has(n.id)),edges:b.edges.filter(e=>!gone.has(e.from)&&!gone.has(e.to))})
    select([]);connect('')
  }
  function duplicate(source=b){
    const keys=related(source,source===b?ids:source.nodes.map(n=>n.id),'children')
    const copies=source.nodes.filter(n=>keys.has(n.id))
    const map=new Map(copies.map(n=>[n.id,uid()]))
    const clone=copies.map(n=>({...n,id:map.get(n.id)!,parent:map.get(n.parent)??page,x:n.x+32,y:n.y+36}))
    insert(clone,source.edges.filter(e=>map.has(e.from)&&map.has(e.to)).map(e=>({from:map.get(e.from)!,to:map.get(e.to)!})))
  }
  function join(from:string,to:string){
    if(!byId.has(to)||!byId.has(from)||related(b,[from],'inputs').has(to)){
      warn('Choose another block to avoid a loop.')
    }else if(!b.edges.some(e=>e.from===from&&e.to===to))edit({...b,edges:[...b.edges,{from,to}]})
    connect('');hover(undefined)
  }
  function begin(e:Pointer,mode:Gesture['mode'],targets=ids){
    if(e.button===2)return
    e.preventDefault();e.stopPropagation()
    const start=point(e)
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current={mode,start,view:v,ids:targets,base:b,path:mode==='pen'?[world(start,v)]:undefined}
    show('');warn('');place(undefined);hover(world(start,v))
    if(mode!=='wire')connect('')
  }
  function down(e:Pointer,id?:string){
    if(e.button===2||drag.current)return
    if(!link&&tool==='select'&&!space.current&&(e.target as Element).closest('video[controls],audio[controls],.cn-tool :is(input,textarea,button,select,label,.cn-table>div)')){
      e.stopPropagation()
      if(id)select([id])
      show('');return
    }
    if(space.current||e.button===1||tool==='pan')return begin(e,'pan')
    if(tool==='pen')return begin(e,'pen')
    if(!id){select([]);return begin(e,e.shiftKey?'box':'pan',[])}
    if(link&&link!==id){e.stopPropagation();join(link,id);return}
    if(e.shiftKey){select(ids.includes(id)?ids.filter(i=>i!==id):[...ids,id]);e.stopPropagation();return}
    const next=ids.includes(id)?ids:[id]
    select(next)
    begin(e,'move',next)
  }
  function move(e:Pointer){
    const g=drag.current
    if(!g&&!link)return
    const here=point(e),p=world(here,v)
    hover(p)
    if(!g)return
    const dx=here.x-g.start.x,dy=here.y-g.start.y
    if(g.mode==='pan')view({...g.view,x:g.view.x+dx,y:g.view.y+dy})
    if(g.mode==='pen')g.path!.push(p)
    if(g.mode==='move'||g.mode==='resize'){
      set({...g.base,nodes:g.base.nodes.map(n=>!g.ids.includes(n.id)?n:g.mode==='move'?
        {...n,x:n.x+dx/v.z,y:n.y+dy/v.z}:{...n,w:Math.max(100,n.w+dx/v.z),h:Math.max(80,n.h+dy/v.z)})})
    }
  }
  function end(e:Pointer){
    const g=drag.current
    if(!g)return
    drag.current=null;hover(undefined)
    if(e.type==='pointercancel'){set(g.base);connect('');return}
    if(g.mode==='wire'){
      const id=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-node]')?.getAttribute('data-node')
      if(id&&id!==link)join(link,id)
      else if(Math.hypot(e.clientX-g.start.x,e.clientY-g.start.y)>6)connect('')
    }
    if(g.mode==='box'&&rect)select(nodes.filter(n=>n.x+n.w>rect.x&&n.x<rect.x+rect.w&&n.y+n.h>rect.y&&n.y<rect.y+rect.h).map(n=>n.id))
    if((g.mode==='move'||g.mode==='resize')&&g.base!==b)edit(b,'',g.base)
    if(g.path?.length){
      const path=g.path
      const x=Math.min(...path.map(p=>p.x)),y=Math.min(...path.map(p=>p.y))
      const n=card('ink',x,y,page)
      n.w=Math.max(1,...path.map(p=>p.x-x));n.h=Math.max(1,...path.map(p=>p.y-y));n.color=color;n.text=String(stroke)
      n.path='M'+path.map(p=>(p.x-x).toFixed(1)+' '+(p.y-y).toFixed(1)).join(' L')+' l0.01 0'
      edit({...b,nodes:[...b.nodes,n]});select([])
    }
  }
  useEffect(()=>{
    function wheel(e:WheelEvent){
      if((e.target as Element).closest('textarea,select,.cn-tool')&&!e.ctrlKey)return
      e.preventDefault()
      if(drag.current)return
      if(e.shiftKey||e.deltaX&&!e.ctrlKey)view(old=>({...old,x:old.x-(e.deltaX||e.deltaY),y:old.y-(e.shiftKey?0:e.deltaY)}))
      else view(old=>zoom(old,Math.exp(-e.deltaY*.0018),point(e)))
    }
    const el=graph.current!
    el.addEventListener('wheel',wheel,{passive:false})
    return ()=>el.removeEventListener('wheel',wheel)
  },[])
  useEffect(()=>{
    const reset=()=>{space.current=false}
    const key=(e:KeyboardEvent)=>{
      if(picker||drag.current)return
      const k=e.key.toLowerCase(),cmd=e.ctrlKey||e.metaKey
      if(k==='escape'){show('');connect('');select([]);choose('select');warn('');(document.activeElement as HTMLElement)?.blur();return}
      if(cmd&&k==='s'){e.preventDefault();save(b);return}
      if((e.target as Element).closest('textarea,input,select'))return
      if(cmd){
        if(k==='z'||k==='y'){e.preventDefault();history(k==='z'&&!e.shiftKey)}
        if(k==='d'&&active.length){e.preventDefault();duplicate()}
        if(k==='a'){e.preventDefault();select(nodes.map(n=>n.id))}
        if(k==='c'&&active.length){
          const all=related(b,ids,'children')
          stash.current={...b,nodes:b.nodes.filter(n=>all.has(n.id))}
        }
        if(k==='v'&&stash.current){e.preventDefault();duplicate(stash.current)}
        if(k==='f'){e.preventDefault();toggle('find')}
        return
      }
      if(k===' '){e.preventDefault();space.current=true}
      if(k==='delete'||k==='backspace'){if(active.length){e.preventDefault();remove()}}
      if(k==='v')choose('select')
      if(k==='h')choose('pan')
      if(k==='p')choose('pen')
      if(k==='t')add('text')
      if(k==='n')add('note')
      if(k==='0')view(viewFor(nodes))
      if(k==='='||k==='+')view(zoom(v,1.2))
      if(k==='-')view(zoom(v,1/1.2))
      if(k.startsWith('arrow')&&active.length){
        e.preventDefault()
        const step=e.shiftKey?10:1
        edit({...b,nodes:b.nodes.map(n=>ids.includes(n.id)?{...n,x:n.x+(k==='arrowright'?step:k==='arrowleft'?-step:0),y:n.y+(k==='arrowdown'?step:k==='arrowup'?-step:0)}:n)},'nudge')
      }
    }
    function up(e:KeyboardEvent){if(e.key===' ')reset()}
    window.addEventListener('keydown',key);window.addEventListener('keyup',up);window.addEventListener('blur',reset)
    return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('keyup',up);window.removeEventListener('blur',reset)}
  })
  useEffect(()=>{
    document.title=(b.title||'Untitled')+' · Esquisse Canvas'
  },[b.title])
  useEffect(()=>{
    if(saving==='Saved locally')return
    const prevent=(e:BeforeUnloadEvent)=>e.preventDefault()
    window.addEventListener('beforeunload',prevent)
    return ()=>window.removeEventListener('beforeunload',prevent)
  },[saving])
  async function studio(n:Card){
    const {prompt}=inputs(b,n.id)
    if(saving!=='Saved locally')return
    const hash=new URLSearchParams({prompt:prompt.slice(0,2000),board:b.id,node:n.id})
    location.assign('/'+n.kind+'?model='+encodeURIComponent(n.model??'demo')+'#'+hash)
  }
  function workflow(){
    const p=world(center(),v)
    const start=nodes.length?Math.max(...nodes.map(n=>n.x+n.w))+120:p.x-550
    const a=card('prompt',start,p.y-83,page),i=card('image',start+390,p.y-170,page),m=card('video',start+810,p.y-120,page)
    a.text=draft.trim();say('')
    insert([a,i,m],[{from:a.id,to:i.id},{from:i.id,to:m.id}]);view(viewFor([a,i,m]));select([])
  }
  function body(n:Card){
    const change=(fields:Partial<Card>,group?:string)=>patch(n.id,fields,group)
    if(n.kind==='assistant')return <Assistant node={n} change={change} context={inputs(b,n.id).prompt}/>
    if(n.kind==='table')return <DataTable node={n} change={change}/>
    if(n.kind==='voiceover')return <Voiceover node={n} change={change} script={inputs(b,n.id).prompt}/>
    if(n.kind==='translate')return <Translate node={n} change={change} script={inputs(b,n.id).prompt}/>
    if(n.kind==='voice')return <ChangeVoice node={n} change={change} source={inputs(b,n.id).media.find(m=>m.blob?.type.startsWith('audio/'))}
      output={blob=>add('media',{blob,text:'Voice '+(n.rate??1).toFixed(2)+'x.wav',h:112})}/>
    if(n.kind==='media')return <Media node={n}/>
    if(n.kind==='ink')return <svg width="100%" height="100%" overflow="visible"><path d={n.path} fill="none" stroke={n.color} strokeWidth={+n.text||4} strokeLinecap="round" strokeLinejoin="round"/></svg>
    if(n.kind==='heart')return <Glyph name="heart"/>
    if(n.kind==='shape')return null
    if(n.kind==='page'){
      const children=b.nodes.filter(m=>m.parent===n.id)
      return <div><strong>{children.length?children.length+(children.length===1?' block':' blocks'):'Empty page'}</strong>
        <button onPointerDown={e=>e.stopPropagation()} onClick={()=>enter(n.id)}><Label text="Double-click to enter"/></button></div>
    }
    if(n.kind==='image'||n.kind==='video'){
      const {media,prompt}=inputs(b,n.id)
      const visual=media.find(m=>m.art||m.blob?.type.startsWith('image/')||n.kind==='video'&&m.blob?.type.startsWith('video/'))
      const model=models[n.kind].find(m=>m.id===n.model)
      return <div className="ce-gen">
        {visual?<Media node={visual}/>:<img src="/esquisse-logo.png" alt=""/>}
        <footer onPointerDown={e=>e.stopPropagation()}>
          {prompt&&<p title={prompt}>{prompt}</p>}
          <div><select aria-label={names[n.kind]+' model'} value={model?.id} onChange={e=>patch(n.id,{model:e.target.value})}>
            {models[n.kind].map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select>
            <button disabled={saving!=='Saved locally'} title={'Open '+names[n.kind]+' Studio with connected inputs'} onClick={()=>studio(n)}><Label text="Open studio"/> <Glyph name="arrow"/></button></div>
        </footer>
      </div>
    }
    return <textarea id={n.id} aria-label={names[n.kind]} placeholder={n.kind==='prompt'?'Type your prompt here':n.kind==='comment'?'Add a comment…':'Type here…'}
      onPointerDown={e=>{if(tool==='select'&&!space.current&&!link){e.stopPropagation();select([n.id]);show('')}}}
      value={n.text} onChange={e=>patch(n.id,{text:e.target.value},n.id)}/>
  }
  const extent=nodes.length?bounds(nodes):null
  const mini=extent?Math.min(190/extent.w,122/extent.h):1
  const selectTool=(next:typeof tool)=>{choose(next);select([]);show('');connect('')}
  const openAdd=(e:React.MouseEvent)=>{
    if((e.target as Element).closest('[data-node]'))return
    e.preventDefault()
    place(world(point(e),v));show('add');select([]);choose('select')
  }
  const style={left:v.x,top:v.y,transform:'scale('+v.z+')'}
  return <main className="ce-board" aria-label={ui("Canvas editor")}>
    <input hidden ref={upload} type="file" aria-label={ui("Upload from device")}
      accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime,audio/*"
      onChange={e=>{
        const file=e.target.files?.[0]
        e.target.value=''
        if(!file)return
        if(!/^(image\/(png|jpeg|webp)|video\/(mp4|webm|quicktime)|audio\/[a-z0-9.+-]+)$/i.test(file.type)){
          place(undefined);warn('Choose a PNG, JPEG, WebP, MP4, MOV, WebM or audio file.');return
        }
        warn('')
        add('media',{blob:file,text:file.name})
        const type=file.type.startsWith('audio/')?'audio':file.type.startsWith('video/')?'video':'image'
        void storeMedia(owner,[{id:uid(),blob:file,name:file.name,type,date:new Date().toISOString()}])
          .catch(()=>warn('Added to the board, but could not save to Assets.'))
      }}/>
    <div className={'ce-space ce-'+tool} ref={graph} style={{backgroundSize:(21*v.z)+'px '+(21*v.z)+'px',backgroundPosition:v.x+'px '+v.y+'px'}}
      onPointerDown={e=>down(e)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      onContextMenu={openAdd} onDoubleClick={openAdd}
      onDragOver={e=>e.preventDefault()} onDrop={e=>{
        e.preventDefault()
        const p=world(point(e),v)
        const files=Array.from(e.dataTransfer.files).filter(file=>/^(image\/(png|jpeg|webp)|video\/(mp4|webm|quicktime)|audio\/[a-z0-9.+-]+)$/i.test(file.type))
        if(files.length)insert(files.map((file,i)=>({...card('media',p.x+i*342,p.y,page),text:file.name,blob:file})))
        else warn('Drop a PNG, JPEG, WebP, MP4, MOV, WebM or audio file.')
      }}>
      {!nodes.length&&!panel&&tool==='select'&&<div className="ce-hint">{ui("Double-click to add a block or drop media here")}</div>}
      <div className="ce-world" style={style}>
        <svg className="ce-edges" width="1" height="1" overflow="visible">
          {b.edges.map(edge=>{
            const a=byId.get(edge.from),c=byId.get(edge.to)
            if(!a||!c)return null
            const d=curve(port(a),port(c,true))
            return <g key={a.id+c.id}><path d={d}/><path d={d} className="ce-hit" onPointerDown={e=>e.stopPropagation()} onClick={()=>edit({...b,edges:b.edges.filter(x=>x!==edge)})}><title>{ui("Disconnect")}</title></path></g>
          })}
          {origin&&tip&&<path d={curve(port(origin),tip)} strokeDasharray="5 6"/>}
          {gesture?.path&&<polyline points={gesture.path.map(p=>p.x+','+p.y).join(' ')} stroke={color} strokeWidth={stroke} strokeLinejoin="round"/>}
          {rect&&<rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} fill="#b788ff24" stroke="#ad82ee"/>}
        </svg>
        {nodes.map(n=>{
          const selected=ids.includes(n.id)
          return <div key={n.id} data-node={n.id} className={'ce-card ce-'+n.kind+(selected?' is-on':'')} style={{left:n.x,top:n.y,width:n.w,height:n.h,'--tone':n.color} as React.CSSProperties}
            onDoubleClick={e=>{e.stopPropagation();if(n.kind==='page')enter(n.id)}} onPointerDown={e=>down(e,n.id)}>
            <div className="ce-label">{n.kind==='media'?n.text:n.kind==='page'?n.text||'Page':names[n.kind]}</div>
            {body(n)}
            <button className="ce-port ce-in" aria-label={'Input '+names[n.kind]} onPointerDown={e=>{e.stopPropagation();if(link)join(link,n.id);else select([n.id])}}/>
            <button className="ce-port ce-out" aria-label={'Connect '+names[n.kind]} title={ui("Drag to another block")} onPointerDown={e=>{connect(n.id);begin(e,'wire',[n.id])}}/>
            {selected&&n.kind!=='ink'&&<button className="ce-corner" aria-label={'Resize '+names[n.kind]} onPointerDown={e=>begin(e,'resize',[n.id])}/>}
          </div>
        })}
      </div>
    </div>
    <div className="ce-left ce-bar">
      <a href="/canvas" title={ui("All boards")} aria-label={ui("All boards")}><img src="/esquisse-logo.png" alt=""/><Glyph name="down"/></a>
      <button onClick={()=>toggle('name')} className="ce-title"><strong>{b.title||'Untitled'}</strong><Glyph name="down"/></button>
      {parent&&<button onClick={()=>enter(parent.parent)}><Glyph name="back"/>{parent.text||'Page'}</button>}
      <Btn icon="undo" label="Undo" action={()=>history(true)} disabled={!undo.current.length}/>
      <Btn icon="redo" label="Redo" action={()=>history(false)} disabled={!redo.current.length}/>
    </div>
    <div className="ce-right ce-bar">
      <span className="ce-state" title={saving} role="status">{saving}</span>
      <span className="ce-avatar">{initial}</span>
      <button aria-label={ui("Chat")} onClick={()=>toggle('chat')}><Glyph name="chat"/><span>{ui("Chat")}</span></button>
      <button aria-label={ui("Share")} className="ce-white" onClick={()=>toggle('share')}><Glyph name="share"/><span>{ui("Share")}</span></button>
    </div>
    {panel==='name'&&<section className="ce-pop ce-name">
      <label>{ui("Board name")}<input autoFocus maxLength={120} value={b.title} onFocus={e=>e.currentTarget.select()}
        onChange={e=>edit({...b,title:e.target.value},'title')} onKeyDown={e=>{if(e.key==='Enter')show('')}}/></label>
      <button onClick={()=>{save(b);show('')}}><Glyph name="check"/>{ui("Save locally")}</button>
      <a href="/canvas"><Glyph name="back"/>{ui("All boards")}</a>
    </section>}
    {panel==='share'&&<section className="ce-pop ce-side">
      <strong>{ui("Share a copy")}</strong>
      <p>{ui("Includes all pages, media and chat messages. Import the file from Canvas on another device.")}</p>
      <button onClick={()=>download(b).catch(()=>warn('Could not export this board. Check media formats.'))}><Glyph name="download"/>{ui("Download board")}</button>
      <button onClick={async()=>{try{await navigator.clipboard.writeText(location.href);show('');warn('Local link copied. Only works in this browser and account.')}catch{warn('Copy the local URL from your address bar.')}}}><Glyph name="copy"/>{ui("Copy local link")}</button>
    </section>}
    {panel==='chat'&&<section className="ce-pop ce-side">
      <strong>{ui("Board chat")}</strong><p>{ui("Saved locally with this board.")}</p>
      <div className="ce-log">{b.chat.map((msg,i)=><div key={i}>{msg}</div>)}</div>
      <form onSubmit={e=>{e.preventDefault();if(message.trim()){edit({...b,chat:[...b.chat,message.trim()]});typeMessage('')}}}>
        <input autoFocus aria-label={ui("Message")} value={message} placeholder={ui("Write a message")} onChange={e=>typeMessage(e.target.value)}/>
        <button disabled={!message.trim()}>{ui("Send")}</button>
      </form>
    </section>}
    {panel==='agent'&&<section className="ce-pop ce-assist">
      <strong>{ui("Ask Agent · Local workflow")}</strong>
      <p>{ui("Start a prompt → image → video sequence. Open a studio to review and run each step.")}</p>
      <textarea aria-label={ui("Creative brief")} autoFocus placeholder={ui("Describe the shot…")} value={draft} onChange={e=>say(e.target.value)}/>
      <button onClick={workflow}><Glyph name="spark"/>{ui("Build workflow")}</button>
      <a href="/agent"><Glyph name="arrow"/>{ui("Open Régie")}</a>
    </section>}
    <div className="ce-zoom ce-bar">
      <Btn icon="minus" label="Zoom out" action={()=>view(zoom(v,1/1.2))}/>
      <button title={ui("Actual size")} onClick={()=>view(zoom(v,1/v.z))}>{Math.round(v.z*100)}%</button>
      <Btn icon="plus" label="Zoom in" action={()=>view(zoom(v,1.2))}/>
      <i/><Btn icon="select" label="Fit to view" action={()=>view(viewFor(nodes))}/>
      <Btn icon="map" label="Minimap" action={()=>toggle('map')} on={panel==='map'}/>
    </div>
    {panel==='map'&&<section className="ce-pop ce-map">
      {!extent?ui("No blocks"):nodes.map(n=><button key={n.id} aria-label={'Go to '+names[n.kind]} style={{left:10+(n.x-extent.x)*mini,top:10+(n.y-extent.y)*mini,width:Math.max(3,n.w*mini),height:Math.max(3,n.h*mini)}}
        onClick={()=>{view(viewFor([n]));select([n.id])}}/>)}
    </section>}
    <div className="ce-dock ce-bar" role="toolbar" aria-label={ui("Canvas tools")}>
      <Btn label="Select" icon="move" on={tool==='select'} action={()=>selectTool('select')}/>
      <Btn label="Hand" icon="pan" on={tool==='pan'} action={()=>selectTool('pan')}/><i/>
      <Btn label="Pen" icon="canvas" on={tool==='pen'} action={()=>selectTool(tool==='pen'?'select':'pen')}/>
      {(['note','text','prompt'] as const).map(k=><Btn key={k} label={names[k]} icon={symbols[k]} action={()=>add(k)}/>)}
      <i/><Btn label="Find" icon="search" action={()=>toggle('find')} on={panel==='find'}/>
      <Btn label="Add node" icon={panel==='add'?'close':'plus'} action={()=>toggle('add')} on={panel==='add'}/>
    </div>
    {tool==='pen'&&!panel&&<div className="ce-tools ce-bar"><input aria-label={ui("Pen color")} type="color" value={color} onChange={e=>tint(e.target.value)}/>
      <input type="range" min="1" max="24" aria-label={ui("Pen width")} value={stroke} onChange={e=>width(+e.target.value)}/>{stroke}{ui("px")}</div>}
    {!!active.length&&!panel&&tool==='select'&&<div className="ce-tools ce-bar">
      {single&&['note','shape','text','heart','ink'].includes(single.kind)&&<input aria-label={ui("Block color")} type="color" value={single.color} onChange={e=>patch(single.id,{color:e.target.value},'color')}/>}
      {single?.kind==='page'&&<><input aria-label={ui("Page name")} maxLength={50} placeholder={ui("Page")} value={single.text} onChange={e=>patch(single.id,{text:e.target.value},single.id)}/><button onClick={()=>enter(single.id)}>{ui("Enter")}</button></>}
      {single&&<Btn icon="arrow" label="Connect" on={!!link} action={()=>connect(link?'':single.id)}/>}
      <Btn icon="copy" label="Duplicate selection" action={()=>duplicate()}/>
      <Btn icon="remove" label="Delete selection" action={remove}/>
    </div>}
    {panel==='add'&&<AddNode add={action=>{
      if(action==='upload'){show('');upload.current?.click()}
      else add(action)
    }} close={()=>{show('');place(undefined)}}/>}
    {panel==='find'&&<section className="ce-pop ce-find">
      <input type="search" autoFocus value={query} aria-label={ui("Search blocks")} placeholder={ui("Find on this board")} onChange={e=>search(e.target.value)}/>
      {b.nodes.filter(n=>(names[n.kind]+' '+n.text).toLowerCase().includes(query.toLowerCase())).map(n=>
        <button key={n.id} onClick={()=>{enter(n.parent);select([n.id]);view(viewFor([n]))}}><Glyph name={symbols[n.kind]}/>{n.text||names[n.kind]}</button>)}
    </section>}
    <div className="ce-agent ce-bar"><button aria-label={ui("Ask Agent")} onClick={()=>toggle('agent')}><Glyph name="spark"/><span>{ui("Ask Agent")}</span></button></div>
    {(error||link)&&<button className="ce-toast" onClick={()=>{warn('');connect('')}}>{error||'Select a destination block · Esc to cancel'}</button>}
    {picker&&<AssetPicker owner={owner} video audio selected={[]} close={()=>{pick(false);place(undefined)}} pick={async(blob,name)=>add('media',{blob,text:name})}/>}
  </main>
}
