import { Label } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import { CommunityIcon as Icon } from './icons'
import { Favorite } from './favorite'
import type { Shot } from '../../lib/shot-catalog'

function Player({shot}:{shot:Shot}){
  const media=useRef<HTMLVideoElement>(null)
  const [playing,setPlaying]=useState(false)
  const [muted,mute]=useState(true)
  const [failed,fail]=useState(false)
  useEffect(()=>{
    const video=media.current
    if(!video)return
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)void video.play().catch(()=>{})
    const visibility=()=>{if(document.hidden)video.pause()}
    document.addEventListener('visibilitychange',visibility)
    return ()=>{video.pause();document.removeEventListener('visibilitychange',visibility)}
  },[])
  if(failed)return <p role="status"><Label text="This shot could not be loaded."/></p>
  if(!shot.video)return <img src={shot.image} alt={shot.name} onError={()=>fail(true)}/>
  return <>
    <video src={shot.video} poster={shot.image} ref={media} loop muted={muted} playsInline
      onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onError={()=>fail(true)}/>
    <button className="cm-play" aria-label={(playing?'Pause ':'Play ')+shot.name}
      onClick={()=>playing?media.current?.pause():void media.current?.play().catch(()=>fail(true))}>
      {!playing&&<Icon name="play"/>}
    </button>
    <button className="cm-volume" aria-label={muted?'Unmute':'Mute'} onClick={()=>mute(!muted)}>
      <Icon name={muted?'muted':'sound'}/>
    </button>
  </>
}

export function Discovery({items,start,favorites,toggle,close,inspect}:{
  inspect:(index:number)=>void;items:Shot[];start:number;favorites:string[];toggle:(id:string)=>void;close:()=>void
}){
  const modal=useRef<HTMLDialogElement>(null)
  const reel=useRef<HTMLDivElement>(null)
  const [index,setIndex]=useState(start)
  const shot=items[index]
  useEffect(()=>{
    const dialog=modal.current!
    dialog.showModal()
    reel.current!.scrollTop=start*reel.current!.clientHeight
    return ()=>dialog.close()
  },[start])
  function move(delta:number){
    const node=reel.current!
    node.scrollTo({top:(index+delta)*node.clientHeight,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }
  return <dialog ref={modal} className="cm-discovery" aria-label="Discovery" onCancel={close}
    onKeyDown={e=>{
      if(['ArrowDown','ArrowUp','PageDown','PageUp'].includes(e.key)){
        e.preventDefault()
        move(e.key.endsWith('Down')?1:-1)
      }
    }}>
    <header><span><Icon name="compass"/><Label text="Discovery"/></span><button aria-label="Close discovery" onClick={close}><Icon name="close"/></button></header>
    <div className="cm-reel" ref={reel} onScroll={e=>{
      const {scrollTop,clientHeight}=e.currentTarget
      if(clientHeight)setIndex(Math.max(0,Math.min(items.length-1,Math.round(scrollTop/clientHeight))))
    }}>
      {items.map((item,i)=><div className="cm-frame" key={item.id} aria-hidden={i!==index}>
        {i===index?<Player shot={item}/>:Math.abs(i-index)===1&&item.image?<img src={item.image} alt=""/>:null}
      </div>)}
    </div>
    <footer>
      <div aria-live="polite">
        <small>{shot.credits?<a href={shot.credits} target="_blank" rel="noreferrer">{shot.source} ↗</a>:shot.source} · {index+1} / {items.length}</small>
        <h2>{shot.name}</h2>
      </div>
      <button aria-label="Shot details" onClick={()=>inspect(index)}><Icon name="info"/></button>
      {shot.studio&&<a aria-label="Open in Video Studio" href={shot.studio}><Icon name="open"/></a>}
      <Favorite shot={shot} saved={favorites.includes(shot.id)} toggle={()=>toggle(shot.id)}/>
    </footer>
    <aside>
      <button aria-label="Previous shot" disabled={!index} onClick={()=>move(-1)}><Icon name="up"/></button>
      <button aria-label="Next shot" disabled={index===items.length-1} onClick={()=>move(1)}><Icon name="down"/></button>
    </aside>
  </dialog>
}
