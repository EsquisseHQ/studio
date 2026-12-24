import { Label } from '../../i18n'
import {useEffect,useRef,useState} from 'react'
import {VideoIcon} from '../video-media'
import type {Clip} from './clip'

type Stroke={points:number[][],color:string,width:number,erase:boolean}
export function Sketch({clip,close,choose,apply}:{clip?:Clip,close:()=>void,choose:()=>void,apply:(f:File,create:boolean)=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const video=useRef<HTMLVideoElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const [lines,set]=useState<Stroke[]>([])
  const [redo,restore]=useState<Stroke[]>([])
  const [color,tint]=useState('#db80ff')
  const [width,size]=useState(8)
  const [erase,eraser]=useState(false)
  const [time,seek]=useState(0)
  const [duration,total]=useState(0)
  const [create,mode]=useState(false)
  const [error,warn]=useState('')
  useEffect(()=>{
    const d=dialog.current!
    d.showModal()
    return ()=>d.close()
  },[])
  useEffect(()=>{
    const c=canvas.current!,ctx=c.getContext('2d')!
    ctx.clearRect(0,0,c.width,c.height)
    for(const l of lines){
      ctx.globalCompositeOperation=l.erase?'destination-out':'source-over'
      ctx.strokeStyle=l.color;ctx.lineWidth=l.width;ctx.lineCap='round';ctx.lineJoin='round'
      ctx.beginPath()
      for(const [x,y] of l.points)ctx.lineTo(x,y)
      ctx.stroke()
    }
  },[lines])
  function position(e:React.PointerEvent<HTMLCanvasElement>){
    const c=e.currentTarget,r=c.getBoundingClientRect()
    return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]
  }
  function finish(){
    const c=canvas.current!,frame=document.createElement('canvas'),v=video.current
    if(v?.seeking)return warn('Wait until the selected frame appears.')
    frame.width=c.width;frame.height=c.height
    const ctx=frame.getContext('2d')!
    if(v&&duration)ctx.drawImage(v,0,0,c.width,c.height)
    else{ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)}
    ctx.drawImage(c,0,0)
    frame.toBlob(blob=>{
      if(!blob)return warn('Could not capture this frame.')
      apply(new File([blob],'sketch-'+time.toFixed(2)+'.jpg',{type:blob.type}),create)
    },'image/jpeg',.95)
  }
  return <dialog className="ve-sketch" ref={dialog} onCancel={close} aria-label="Draw to Edit">
    <header><div className="ve-segments">
      <button aria-pressed={create} onClick={()=>mode(true)}><Label text="Draw to Video"/></button>
      <button aria-pressed={!create} onClick={()=>mode(false)}><Label text="Draw to Edit"/></button>
    </div><button aria-label="Close drawing" onClick={close}><VideoIcon name="close"/></button></header>
    <h2>{create?'Draw to Video':'Draw to Edit'}</h2>
    <p>{create?'Animate a sketch with Seedance using it as a reference.':'Sketch on a frame to show what to add, replace or remove.'}</p>
    <div className="ve-board">
      {clip&&<video muted playsInline src={clip.url} ref={video} onError={()=>warn('Choose a video this browser can play.')}
        onLoadedData={e=>{
          const v=e.currentTarget,c=canvas.current!,scale=Math.min(1,1920/Math.max(v.videoWidth,v.videoHeight))
          c.width=v.videoWidth*scale;c.height=v.videoHeight*scale
          c.style.setProperty('--sketch-width',50*c.width/c.height+'dvh');total(v.duration);set([])
        }}/>}
      <canvas aria-label="Sketch" width="1280" height="720" hidden={!create&&!clip} ref={canvas}
        onPointerDown={e=>{
          const c=e.currentTarget,p=position(e)
          c.setPointerCapture(e.pointerId);restore([])
          set(prev=>[...prev,{color,erase,width:width*c.width/c.clientWidth,points:[p,p]}])
        }}
        onPointerMove={e=>{
          if(!e.currentTarget.hasPointerCapture(e.pointerId))return
          const p=position(e)
          set(prev=>prev.length?[...prev.slice(0,-1),{...prev.at(-1)!,points:[...prev.at(-1)!.points,p]}]:prev)
        }}/>
      {!clip&&!create&&<button onClick={choose}><VideoIcon name="upload"/><Label text="Upload media"/></button>}
    </div>
    {clip&&duration>0&&<label><Label text="Frame ·"/> {time.toFixed(2)}s<input aria-label="Frame" type="range" min={0} step={.01} max={duration} value={time}
      onChange={e=>{video.current!.currentTime=e.target.valueAsNumber;seek(e.target.valueAsNumber)}}/></label>}
    {(clip||create)&&<footer>
      <input type="color" aria-label="Brush color" value={color} onChange={e=>{tint(e.target.value);eraser(false)}}/>
      <input type="range" aria-label="Brush width" min={1} max={60} value={width} onChange={e=>size(e.target.valueAsNumber)}/>
      <button aria-pressed={erase} onClick={()=>eraser(!erase)}><Label text="Eraser"/></button>
      <button disabled={!lines.length} onClick={()=>{restore([...redo,lines.at(-1)!]);set(lines.slice(0,-1))}}><Label text="Undo"/></button>
      <button disabled={!redo.length} onClick={()=>{set([...lines,redo.at(-1)!]);restore(redo.slice(0,-1))}}><Label text="Redo"/></button>
      <button onClick={()=>{set([]);restore([])}}><Label text="Clear"/></button>
      <button className="ve-render" disabled={!lines.length||!!clip&&!duration} onClick={finish}><Label text="Use sketch"/></button>
    </footer>}
    {error&&<p role="alert">{error}</p>}
  </dialog>
}
