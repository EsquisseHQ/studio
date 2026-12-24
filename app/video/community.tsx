import { Label } from '../i18n'
import {useEffect,useRef,useState} from 'react'
import {motions,type Motion} from './motion/library'
import {VideoIcon} from './video-media'

export type ClipUse='References'|'Edit'|'Extend'

function ClipTile({clip,open}:{clip:Motion;open:()=>void}){
  const player=useRef<HTMLVideoElement>(null)
  function play(){
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)void player.current?.play().catch(()=>{})
  }
  function stop(){player.current?.pause()}
  return <button aria-label={'Preview '+clip.name} onClick={()=>{stop();open()}}
    onMouseEnter={play} onMouseLeave={stop} onFocus={play} onBlur={stop}>
    <video muted playsInline loop ref={player} src={clip.src} poster={clip.poster} preload="none"/>
    <span>{clip.name}<VideoIcon name="open"/></span>
  </button>
}

function Preview({clip,close,use}:{clip:Motion;close:()=>void;use:(file:File,mode:ClipUse)=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [busy,setBusy]=useState(false)
  const [error,warn]=useState('')
  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    return ()=>el.close()
  },[])
  async function choose(mode:ClipUse){
    setBusy(true)
    try{
      const response=await fetch(clip.src)
      if(!response.ok)throw Error()
      const file=new File([await response.blob()],clip.name+'.mp4',{type:'video/mp4'})
      if(!dialog.current?.open)return
      use(file,mode)
      close()
    }catch{warn('Could not load this video. Try another clip.');setBusy(false)}
  }
  return <dialog className="vc-preview" ref={dialog} aria-label={clip.name} onCancel={close}
    onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <section>
      <header><h2>{clip.name}</h2><button aria-label="Close preview" onClick={close}><VideoIcon name="close"/></button></header>
      <video src={clip.src} poster={clip.poster} autoPlay controls loop playsInline/>
      {error&&<p role="alert">{error}</p>}
      <footer>
        <a href={clip.src} download={clip.name+'.mp4'} aria-label="Download clip"><VideoIcon name="download"/></a>
        {(['References','Edit','Extend'] as const).map(mode=><button key={mode} disabled={busy} onClick={()=>void choose(mode)}>
          {mode==='References'?'Use as reference':mode}</button>)}
      </footer>
    </section>
  </dialog>
}

export function Community({use}:{use:(file:File,mode:ClipUse)=>void}){
  const [selected,select]=useState<Motion>()
  return <div className="vc-community">
    <div className="vc-intro"><h2><Label text="Community trends"/></h2>
      <p><Label text="Explore camera moves, performances and framing. Pick a clip to start your own shot."/></p>
    </div>
    <div className="vc-trends">{motions.map(clip=><ClipTile key={clip.id} clip={clip} open={()=>select(clip)}/>)}</div>
    <a className="vc-credits" href="/motion/credits.md" target="_blank" rel="noreferrer">Studio samples &amp; Pexels · Clip credits</a>
    {selected&&<Preview clip={selected} use={use} close={()=>select(undefined)}/>}
  </div>
}
