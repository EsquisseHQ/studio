'use client'
import { useCopy } from '../i18n'

import { useEffect, useRef, useState } from 'react'
import { authClient } from '../../lib/auth-client'
import { samples, type Shot } from '../../lib/shot-catalog'
import { localShot, orientation } from './recreate'
import { ShotDetails } from './shot-details'
import { ShotFilters, initialFilters } from './shot-filters'
import { collectAssets, libraryPreferences } from '../assets/library-data'
import { CommunityBar } from './bar'
import { CommunityIcon as Icon } from './icons'
import { Favorite } from './favorite'
import { Discovery } from './discovery'

const discoveryOrder=(list:Shot[])=>[...list.filter(s=>s.ratio==='9/16'),...list.filter(s=>s.ratio!=='9/16')]
const filters=['All','Video','Image','My Favorites'] as const
type Filter=typeof filters[number]

function Tile({shot,open,saved,toggle}:{shot:Shot;open:()=>void;saved:boolean;toggle:()=>void}){
  const ui=useCopy()
  const media=useRef<HTMLVideoElement>(null)
  return <article className="cm-tile" style={{aspectRatio:shot.ratio}}
    onMouseEnter={()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)void media.current?.play().catch(()=>{})}}
    onMouseLeave={()=>media.current?.pause()}>
    <button className="cm-cover" onClick={()=>{media.current?.pause();open()}} aria-label={'View '+shot.name}>
      {shot.video?<video muted loop playsInline ref={media} preload={shot.image?'none':'metadata'} poster={shot.image} src={shot.video}/>:
        <img src={shot.image} alt="" loading="lazy"/>}
      {shot.video && <i><Icon name="play"/></i>}
      <span>{shot.name}</span>
    </button>
    <Favorite shot={shot} saved={saved} toggle={toggle}/>
    {shot.studio && <a className="cm-open" href={shot.studio} aria-label={'Open '+shot.name+' in Video Studio'} title={ui("Open in Video Studio")}><Icon name="open"/></a>}
  </article>
}

export function Shots(){
  const {data}=authClient.useSession()
  return <Gallery key={data?.user.id??'guest'} owner={data?.user.id}/>
}

function Gallery({owner}:{owner?:string}){
  const ui=useCopy()
  const [query,search]=useState('')
  const [options,change]=useState(initialFilters)
  const [opened,view]=useState('')
  const [group,remember]=useState<Shot[]>([])
  const [filter,select]=useState<Filter>('All')
  const [favorites,save]=useState<string[]>([])
  const [personal,setPersonal]=useState<Shot[]>([])
  const [error,warn]=useState('')
  const [feed,show]=useState<{items:Shot[];index:number}|null>(null)
  const key='esquisse.shots.favorites.'+(owner??'guest')
  useEffect(()=>{
    try{
      const ids=JSON.parse(localStorage.getItem(key)??'[]')
      if(Array.isArray(ids))save(ids)
    }catch{warn('Favorites are unavailable in this browser.')}
    if(!owner)return
    let active=true
    const urls:string[]=[]
    async function load(){
      const ids=JSON.parse(localStorage.getItem('esquisse.portfolio.'+owner)??'{}').shots
      if(!Array.isArray(ids)||!ids.length)return
      const {states}=libraryPreferences(owner!)
      const assets=await collectAssets(owner!,blob=>{
        const url=URL.createObjectURL(blob)
        if(active)urls.push(url)
        else URL.revokeObjectURL(url)
        return url
      })
      const selected=assets.filter(a=>ids.includes(a.id)&&a.type!=='audio'&&!states[a.id]?.trash)
      if(active)setPersonal(await Promise.all(selected.map(localShot)))
    }
    load().catch(()=>{if(active)warn('Could not load your profile shots.')})
    return ()=>{active=false;urls.forEach(url=>URL.revokeObjectURL(url))}
  },[key,owner])

  const all=[...personal,...samples]
  const results=all.filter(s=>(s.name+' '+s.source).toLowerCase().includes(query.trim().toLowerCase())
    &&(options.shape==='Any'||orientation(s)===options.shape)
    &&(options.source==='All sources'||s.source.startsWith(options.source)))
  if(options.sort!=='Featured')results.sort((a,b)=>a.name.localeCompare(b.name)*(options.sort==='Title A–Z'?1:-1))
  const browsing=group.length?group:all
  const shot=browsing.find(item=>item.id===opened)
  const narrowed=query||options.shape!=='Any'||options.source!=='All sources'
  const visible=results.filter(s=>filter==='All'||(filter==='Video'&&s.video)||(filter==='Image'&&!s.video)||(filter==='My Favorites'&&favorites.includes(s.id)))
  function favorite(id:string){
    const next=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id]
    save(next)
    try{localStorage.setItem(key,JSON.stringify(next))}catch{warn('Favorites will only last until you reload.')}
  }
  useEffect(()=>{
    function navigate(){
      view(new URLSearchParams(location.hash.slice(1)).get('shot')??'')
      if(location.hash==='#discovery')show({items:discoveryOrder(samples),index:0})
      else show(null)
    }
    navigate()
    window.addEventListener('hashchange',navigate)
    return ()=>window.removeEventListener('hashchange',navigate)
  },[])
  function open(items:Shot[],index:number){
    history.pushState({fromGallery:true},'','#discovery')
    show({items,index})
  }
  function details(items:Shot[],index:number,replace=false){
    const id=items[index].id
    const hash='#shot='+encodeURIComponent(id)
    if(replace)history.replaceState(history.state,'',hash)
    else history.pushState({fromGallery:true},'',hash)
    remember(items);view(id)
  }
  function close(){
    show(null);view('')
    if(history.state?.fromGallery)history.back()
    else history.replaceState(history.state,'',location.pathname+location.search)
  }
  return <main className="cm-page">
    <CommunityBar query={query} search={search} browse={
      <div className="cm-toolbar" role="group" aria-label={ui("Browse shots")}>
        <button onClick={()=>open(discoveryOrder(results),0)} disabled={!results.length} aria-haspopup="dialog"><Icon name="compass"/>{ui("Discovery")}</button>
        {filters.map(label=><button key={label} aria-pressed={filter===label} onClick={()=>select(label)}>
          {label==='My Favorites'&&<Icon name="heart"/>}{ui(label)}
        </button>)}
      </div>
    }>
      <ShotFilters value={options} change={change}/>
      <a className="cm-primary" href="/profile#publish-shot" title={ui("Add a shot to your local profile")}><Icon name="plus"/>{ui("Publish shot")}</a>
    </CommunityBar>
    {error&&<p role="alert">{error}</p>}
    {visible.length?<div className="cm-wall">
      {visible.map((shot,index)=><Tile key={shot.id} shot={shot} saved={favorites.includes(shot.id)}
        toggle={()=>favorite(shot.id)} open={()=>details(visible,index)}/>)}
    </div>:<div className="cm-empty">
      <Icon name={narrowed?'search':'heart'}/>
      <h2>{narrowed?ui("No matching shots"):ui("No favorites yet")}</h2>
      <p>{narrowed?ui("Try a different title or source."):ui("Tap the heart on a shot to save it here.")}</p>
      <button onClick={()=>{select('All');search('');change(initialFilters)}}>{ui("Browse all shots")}</button>
    </div>}
    {shot&&<ShotDetails key={shot.id} shot={shot} saved={favorites.includes(shot.id)} toggle={()=>favorite(shot.id)}
      index={browsing.indexOf(shot)} total={browsing.length} move={i=>details(browsing,i,true)} close={close} owner={owner}/>}
    {feed&&<Discovery inspect={index=>{show(null);details(feed.items,index,true)}} items={feed.items} start={feed.index} favorites={favorites} toggle={favorite} close={close}/>}
  </main>
}
