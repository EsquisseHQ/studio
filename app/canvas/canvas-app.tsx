'use client'
import { useCopy } from '../i18n'

import {useEffect,useRef,useState} from 'react'
import {authClient} from '../../lib/auth-client'
import {useAppearance} from '../appearance-settings'
import {Icon} from '../image/edit/icons'
import {boards,fresh,mediaUrl,templates,readBoard,uid,type Board,type Owner,type Card} from './board'
import dynamic from 'next/dynamic'

const Editor=dynamic(()=>import('./editor'))

export function CanvasApp({id}:{id?:string}){
  const ui=useCopy()
  useAppearance()
  const session=authClient.useSession()
  if(session.isPending)return <main aria-busy="true"/>
  if(session.error&&session.error.status!==503)return <main role="alert">{ui("Could not load your session.")}</main>
  const user=session.data?.user
  return <Library key={(user?.id??'guest')+id} id={id} owner={user?.id??null} initial={user?.name?.slice(0,1).toUpperCase()||'G'}/>
}
export function Media({node}:{node:Card}){
  const [url,set]=useState('')
  useEffect(()=>{
    if(!node.blob)return
    const src=URL.createObjectURL(node.blob)
    set(src)
    return ()=>URL.revokeObjectURL(src)
  },[node.blob])
  if(!node.art&&!url)return null
  if(node.blob?.type.startsWith('audio/'))return <audio controls src={url} preload="metadata" aria-label={node.text}/>
  return node.blob?.type.startsWith('video/')?<video src={url} controls playsInline preload="metadata"/>:<img src={mediaUrl(node)||url} alt={node.text}/>
}

function Hero(){
  const ui=useCopy()
  return <header className="cb-hero">
    <div aria-hidden="true">
      <svg viewBox="0 0 1420 320" preserveAspectRatio="none"><path d="M75 186 C248 186 160 115 320 115 S367 178 502 178 M915 157 C1027 157 944 126 1070 126 S1183 228 1310 228"/></svg>
      {['iris','portrait','coupe','concrete'].map(art=><img key={art} src={'/studies/'+art+'.webp'} alt=""/>)}
      <span>✧</span><em>{ui("ok!")}</em>
    </div>
    <section><i/><i/><i/><i/><small>{ui("ESQUISSE CANVAS")}</small><h1>{ui("Generate stunning")}<br/>{ui("media with AI Canvas")}</h1></section>
  </header>
}
function Library({id,owner,initial}:{id?:string,owner:Owner,initial:string}){
  const ui=useCopy()
  const [items,set]=useState<Board[]>()
  const [error,warn]=useState('')
  const [busy,lock]=useState(false)
  const input=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    let live=true
    const load=()=>boards(owner,id).then(rows=>{if(live)set(rows)}).catch(()=>warn('Local storage is unavailable.'))
    void load()
    if(!id)window.addEventListener('pageshow',load)
    return ()=>{live=false;window.removeEventListener('pageshow',load)}
  },[id,owner])
  async function create(item:Board|File){
    if(busy)return
    lock(true);warn('')
    try{
      const data=item instanceof File?await readBoard(item):item
      await boards(owner,data)
      location.assign('/canvas/'+data.id)
    }catch{lock(false);warn(item instanceof File?'Cannot open this file. Choose an Esquisse .canvas.json file.':'Could not save your board. Check available browser storage.')}
  }
  async function remove(b:Board){
    if(!confirm('Delete “'+b.title+'” and all its pages from this browser?'))return
    try{await boards(owner,b.id,true);set(items=>items?.filter(i=>i.id!==b.id))}catch{warn('Could not delete the board.')}
  }
  if(id){
    if(items?.length)return <Editor initial={initial} owner={owner} board={items[0]}/>
    return <main className="cb-missing">{error||(items?'Board unavailable in this browser or account.':'Opening Canvas…')}<a href="/canvas">{ui("All boards")}</a></main>
  }
  return <main className="cb-home">
    <Hero/>
    <div className="cb-wrap" inert={busy}>
      {error&&<p role="alert">{error}</p>}
      <input type="file" ref={input} hidden accept=".json" aria-label={ui("Import canvas file")} onChange={e=>{
        const file=e.target.files?.[0]
        if(file)void create(file)
        e.target.value=''
      }}/>
      {!items?<section className="cb-empty">{ui("Loading boards…")}</section>:!items.length?
        <section className="cb-empty">
          <div className="cb-stack"><Icon name="plus"/></div><h2>{ui("No Boards")}</h2>
          <p>{ui("Make images, videos, and ideas in one place")}</p>
          <button className="cb-create" onClick={()=>create(fresh())}>{ui("Create Canvas")}</button>
          <button className="cb-import" onClick={()=>input.current?.click()}>{ui("Import board")}</button>
        </section>:<>
        <header className="cb-list"><h2>{ui("My boards")}</h2><button onClick={()=>input.current?.click()}>{ui("Import board")}</button>
          <button className="cb-create" onClick={()=>create(fresh())}>{ui("Create Canvas")}</button></header>
        <div className="cb-grid">{items.map(b=>{
          const cover=b.nodes.find(n=>n.art||n.blob)
          return <article key={b.id}><a href={'/canvas/'+b.id}>
            <div className="cb-cover">{cover?<Media node={cover}/>:<span>{b.nodes.find(n=>n.text)?.text||<Icon name="gallery"/>}</span>}</div>
            <strong>{b.title||'Untitled'}</strong></a>
            <footer><span>{b.nodes.length} {ui("blocks ·")} {new Date(b.modified).toLocaleDateString()}</span>
              <button onClick={()=>create({...b,id:uid(),title:(b.title+' copy').slice(0,120),modified:Date.now()})}>{ui("Duplicate")}</button>
              <button aria-label={'Delete '+b.title} onClick={()=>remove(b)}><Icon name="remove"/></button>
            </footer></article>
        })}</div></>}
      <h2 className="cb-explore"><Icon name="layers"/>{ui("Explore canvas templates")}</h2>
      <div className="cb-grid">{templates.map(t=><button className="cb-template" key={t.name} onClick={()=>create(fresh(t))}>
        <img src={'/studies/'+t.art+'.webp'} alt=""/><span>{t.name}<Icon name="arrow"/></span>
      </button>)}</div>
    </div>
  </main>
}
