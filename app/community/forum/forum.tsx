'use client'
import { useCopy } from '../../i18n'

import { useState, useEffect, useRef } from 'react'
import { authClient } from '../../../lib/auth-client'
import type { BoardData, Message, Community } from '../../../lib/community-forum'
import { samples } from '../../../lib/shot-catalog'
import { AccountIcon } from '../../account-icon'
import { Sidebar, StartCommunity, AboutCommunity, CommunityHeader, Directory, Join, ForumDialog, FeedEditor, type CustomFeed, type User } from './communities'
import { Attachment, FeedIcon, Recent, Share, TopicIcon } from './feed'
import { AuthDialog } from '../../auth-dialog'
import { CommunityBar } from '../bar'
import { CommunityIcon as Icon } from '../icons'

const endpoint='/api/community/forum'
function Author({message}:{message:Message}){
  const ui=useCopy()
  return <span className="cf-author">{message.created===0?<img src="/esquisse-logo.png" alt=""/>:<i/>}
    {message.mine?ui("You"):message.author}
    {message.created>0&&<time dateTime={new Date(message.created).toISOString()}>
      {new Date(message.created).toLocaleDateString('en',{month:'short',day:'numeric'})}
    </time>}
  </span>
}

export function Forum(){
  const {data}=authClient.useSession()
  const owner=data?.user.id??'guest'
  return <Board key={owner} owner={owner} user={data?.user}/>
}

function useStored<T extends unknown[]>(key:string,initial:T){
  const [values,set]=useState<T>(initial)
  const [ready,loaded]=useState(false)
  useEffect(()=>{
    try{
      const cached=JSON.parse(localStorage.getItem(key)??'[]')
      if(Array.isArray(cached))set(cached as T)
    }catch{}
    loaded(true)
  },[key])
  useEffect(()=>{
    if(ready)try{localStorage.setItem(key,JSON.stringify(values))}catch{}
  },[ready,key,values])
  return [values,set] as const
}

function Board({owner,user}:{owner:string;user?:User}){
  const ui=useCopy()
  const prefix='esquisse.forum.'+owner+'.'
  const [page,setPage]=useState('Home')
  const [open,expand]=useState('')
  const [target,jump]=useState('')
  const [query,search]=useState('')
  const [compact,condense]=useState(false)
  const [following,showFollowing]=useState(false)
  const [sort,order]=useState('New')
  const [custom,setCustom]=useStored<CustomFeed[]>(prefix+'feeds',[])
  const [saved,setSaved]=useStored<string[]>(prefix+'saved',[])
  const [legacy,setLegacy]=useStored<string[]>(prefix+'topics',[])
  const [recent,setRecent]=useStored<string[]>(prefix+'recent',[])
  const [modal,dialog]=useState<'start'|'custom'|'edit'|'manage'|'settings'|null>(null)
  const [login,signIn]=useState(false)
  const [draft,compose]=useState(false)
  const [busy,working]=useState(false)
  const [error,warn]=useState('')
  const [data,setData]=useState<(BoardData&{url:string})|null>(null)
  const room=page.startsWith('c/')?page.slice(2):''
  const url=endpoint+'?view=board'+(room?'&community='+encodeURIComponent(room):'')
  const threads=data?.url===url?data.threads:null
  const communities=data?.communities??[]
  const current=room&&threads?communities.find(c=>c.name.toLowerCase()===room.toLowerCase()):undefined
  const selected=custom.find(f=>page==='f/'+f.name)
  const signedIn=!!user
  const epoch=useRef(0)
  useEffect(()=>{
    const controller=new AbortController()
    const version=++epoch.current
    fetch(url,{signal:controller.signal,cache:'no-store'}).then(async response=>{
      const result=await response.json()
      if(version!==epoch.current||controller.signal.aborted)return
      if(!response.ok){warn(result.error||'Could not load discussions.');return}
      setData({...result,url})
    }).catch(()=>{if(!controller.signal.aborted)warn('Could not load discussions. Refresh to try again.')})
    return ()=>controller.abort()
  },[url])
  useEffect(()=>{
    if(current)setRecent(prev=>[current.name,...prev.filter(n=>n!==current.name)].slice(0,4))
  },[current?.name])
  async function send(input:Record<string,unknown>){
    if(!signedIn){signIn(true);return false}
    if(busy)return false
    const version=epoch.current
    working(true);warn('')
    try{
      const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)})
      const result=await response.json()
      if(version!==epoch.current)return false
      if(!response.ok){warn(result.error||'Could not save your change.');return false}
      setData({...result,url})
      return true
    }catch{warn('Connection interrupted. Refresh to check your discussion.');return false}
    finally{working(false)}
  }
  function remove(message:Message){
    if(confirm('Delete this message and any replies?'))void send({action:'delete',id:message.id})
  }
  function save(id:string){
    setSaved(prev=>prev.includes(id)?prev.filter(v=>v!==id):[...prev,id])
  }
  async function toggle(c:Community){
    if(!signedIn){
      setLegacy(prev=>prev.includes(c.name)?prev.filter(n=>n!==c.name):[...prev,c.name])
      return
    }
    if(await send({action:'join',name:c.name,joined:!c.joined})){
      setLegacy(prev=>prev.filter(n=>n!==c.name))
    }
  }
  const list=communities.map(c=>({...c,guest:!user,joined:c.joined||legacy.includes(c.name)}))
  const matches=(value:string)=>value.toLowerCase().includes(query.trim().toLowerCase())
  const directory=list.filter(c=>matches(c.name+' '+c.description))
  function navigate(value:string,id=''){
    setPage(value);search('');showFollowing(false);order('New');expand(id);jump(id)
    compose(false);dialog(null);warn('')
    window.scrollTo(0,0)
  }
  function go(value:string){
    const hash=value==='Home'?'':value.startsWith('c/')?'#'+value:'#view='+encodeURIComponent(value)
    if(location.hash!==hash)history.pushState(null,'',location.pathname+hash)
    navigate(value)
  }
  function visit(id:string){
    history.pushState(null,'','#post='+id)
    navigate('Home',id)
  }
  useEffect(()=>{
    function readLink(){
      const hash=location.hash
      const id=hash.match(/^#post=([a-z0-9-]+)$/)?.[1]
      const name=hash.match(/^#c\/([A-Za-z0-9_]{3,24})$/)?.[1]
      let value='Home'
      if(hash.startsWith('#view=')){
        try{value=decodeURIComponent(hash.slice(6))}catch{}
      }
      navigate(name?'c/'+name:value,id)
    }
    readLink()
    window.addEventListener('hashchange',readLink)
    return ()=>window.removeEventListener('hashchange',readLink)
  },[])
  useEffect(()=>{
    if(threads&&target){
      const post=document.getElementById('post-'+target)
      if(post)post.scrollIntoView({block:'start'})
      else warn('This post is no longer in the feed.')
      jump('')
    }
  },[threads,target])
  function togglePost(id:string){
    expand(open===id?'':id)
    if(location.hash.startsWith('#post='))history.replaceState(null,'',location.pathname)
  }
  function close(){warn('');dialog(null)}
  function show(kind:'start'|'manage'|'custom'|'edit'){
    if(kind==='start'&&!signedIn){signIn(true);return}
    warn('');dialog(kind)
  }
  const visible=(threads??[]).filter(t=>(!selected||selected.topics.includes(t.topic))
    &&(page!=='Saved'||saved.includes(t.id))
    &&(page!=='My posts'||t.mine)
    &&(page!=='My replies'||t.replies.some(r=>r.mine))
    &&(!following||list.some(c=>c.name===t.topic&&c.joined))
    &&matches([t.title,t.body,t.topic,t.author,...t.replies.map(r=>r.body)].join(' ')))
  if(page==='Popular'||sort==='Top')visible.sort((a,b)=>b.score-a.score||b.replies.length-a.replies.length||b.created-a.created)
  if(page==='Home')visible.sort((a,b)=>(b.replies.at(-1)?.created??b.created)-(a.replies.at(-1)?.created??a.created))
  const alert=error&&<p role="alert">{error}</p>
  const editing=modal==='edit'?selected:undefined
  return <main className="cm-page cf-page">
    <CommunityBar forum query={query} search={search}>
      {current&&<button className="cf-back" onClick={()=>go('Home')}><Icon name="left"/>{ui("Home")}</button>}
    </CommunityBar>
    <div className="cf-layout" data-room={!!current}>
      <Sidebar user={user} alias={data?.alias} active={page} go={go} communities={list} recent={recent}
        custom={custom} dialog={show} login={()=>signIn(true)}/>
      {current&&<CommunityHeader community={list.find(c=>c.name===current.name)!} toggle={toggle} busy={busy}
          post={()=>signedIn?compose(!draft):signIn(true)}/>}
      <section aria-label={ui("Discussions")} className="cf-feed" data-compact={compact}>
        {page==='Explore'?<h2 className="cf-title">{ui("Explore communities")}</h2>:
          <div className="cf-tabs">
            {current?['New','Top'].map(label=><button key={label} aria-pressed={sort===label} onClick={()=>order(label)}>{label}</button>)
              :page==='Home'?<>
                <button aria-pressed={!following} onClick={()=>showFollowing(false)}>{ui("For you")}</button>
                <button aria-pressed={following} onClick={()=>showFollowing(true)}>{ui("Following")}</button>
              </>:<><h2>{selected?.name??(room?'Community':page)}</h2>
                {selected&&<button onClick={()=>show('edit')}>{ui("Edit feed")}</button>}</>}
            <button aria-label={ui("Compact view")} title={compact?ui("Card view"):ui("Compact view")} aria-pressed={compact} onClick={()=>condense(!compact)}>
              <FeedIcon name={compact?'card':'compact'}/>
            </button>
          </div>}
        {!modal&&alert}
        {draft&&current&&<form key={current.name} className="cf-form" onSubmit={async e=>{
          e.preventDefault()
          if(await send({action:'post',...Object.fromEntries(new FormData(e.currentTarget))})){
            compose(false);order('New');search('');expand('')
          }
        }}>
          <div className="cf-selects">
            <strong>e/{current.name}</strong>
            <select name="shot" aria-label={ui("Attach public shot")}><option value="">{ui("Attach a shot")}</option>
              {samples.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <input required name="title" placeholder={ui("Post title")} aria-label={ui("Post title")} maxLength={140} autoFocus/>
          <textarea required name="body" aria-label={ui("Post body")} placeholder={ui("What would you like to discuss?")} rows={4} maxLength={3000}/>
          <small>{ui("Public in e/")}{current.name} {ui("under")} {data?.alias||'a generated alias'}.</small>
          <div><button type="button" onClick={()=>compose(false)}>{ui("Cancel")}</button><button className="cm-primary" disabled={busy}>{ui("Post")}</button></div>
        </form>}
        {!threads&&!error&&<p role="status">{ui("Loading discussions…")}</p>}
        {page==='Explore'&&threads&&<Directory list={directory} go={go} busy={busy} toggle={toggle}/>}
        {page!=='Explore'&&threads&&!visible.length&&!draft&&<div className="cm-empty"><Icon name="forum"/><h2>
          {following?ui("No posts from your communities"):current&&!query?ui("No posts yet"):page==='Saved'&&!saved.length?ui("No saved posts yet"):ui("No discussions found")}</h2>
          {query?<button onClick={()=>search('')}>{ui("Clear search")}</button>:!current&&<button onClick={()=>go('Explore')}>{ui("Explore communities")}</button>}
        </div>}
        {page!=='Explore'&&visible.map(t=><article id={'post-'+t.id} key={t.id} className="cf-thread" data-expanded={open===t.id}>
          <div className="cf-meta">
            <button className="cf-community" onClick={()=>go('c/'+t.topic)}><TopicIcon topic={t.topic}/>e/{t.topic}</button>
            <Author message={t}/>
            {!current&&<Join community={list.find(c=>c.name===t.topic)!} busy={busy} toggle={toggle}/>}
          </div>
          <h2><button aria-expanded={open===t.id} onClick={()=>togglePost(t.id)}>{t.title}</button></h2>
          <p>{t.body}</p>
          {t.shot&&<Attachment id={t.shot}/>}
          <div className="cf-actions">
            <div className="cf-vote">
              <button aria-label={ui("Upvote")} disabled={busy} aria-pressed={t.vote===1} onClick={()=>send({action:'vote',id:t.id,value:t.vote===1?0:1})}><FeedIcon name="vote"/></button>
              <strong>{t.score}</strong>
              <button aria-label={ui("Downvote")} disabled={busy} aria-pressed={t.vote===-1} onClick={()=>send({action:'vote',id:t.id,value:t.vote===-1?0:-1})}><FeedIcon name="vote"/></button>
            </div>
            <button aria-expanded={open===t.id} onClick={()=>togglePost(t.id)}><FeedIcon name="bubble"/>
              {t.replies.length} {t.replies.length===1?ui("reply"):'replies'}</button>
            <button aria-label={ui("Save post")} title={saved.includes(t.id)?ui("Unsave post"):ui("Save post")} aria-pressed={saved.includes(t.id)}
              onClick={()=>save(t.id)}><AccountIcon name="save"/></button>
            <Share id={t.id}/>
            {t.mine&&<button disabled={busy} onClick={()=>remove(t)}>{ui("Delete")}</button>}
          </div>
          {open===t.id&&<div className="cf-replies">
            {t.replies.map(reply=><div key={reply.id}><Author message={reply}/><p>{reply.body}</p>
              {reply.mine&&<button disabled={busy} onClick={()=>remove(reply)}>{ui("Delete reply")}</button>}</div>)}
            {signedIn?<form className="cf-form" onSubmit={async e=>{
              e.preventDefault()
              const form=e.currentTarget
              if(await send({action:'reply',id:t.id,body:new FormData(form).get('body')}))form.reset()
            }}><textarea aria-label={ui("Your reply")} name="body" required maxLength={3000} placeholder={ui("Write a public reply…")} rows={2}/>
              <button className="cm-primary" disabled={busy}>{ui("Reply")}</button></form>
              :<button onClick={()=>signIn(true)}>{ui("Sign in to reply")}</button>}
          </div>}
        </article>)}
      </section>
      {current&&<AboutCommunity key={current.name} community={current} edit={()=>dialog('settings')}/>}
      {!!threads?.length&&!current&&<Recent threads={threads} visit={visit}/>}
    </div>
      {modal&&<ForumDialog title={modal==='settings'?ui("Edit community"):modal==='start'?ui("Start a community"):modal==='manage'?ui("Manage communities"):editing?ui("Edit feed"):ui("Create a custom feed")} close={close}>
        {alert}
        {modal==='settings'&&current?<form className="cf-form" onSubmit={async e=>{
          e.preventDefault()
          if(await send({action:'edit',...Object.fromEntries(new FormData(e.currentTarget))}))close()
        }}>
          <label>{ui("Description")}<textarea name="description" rows={3} required maxLength={240} defaultValue={current.description}/></label>
          <label>{ui("Community rules")}<textarea name="rules" rows={5} maxLength={1200} placeholder={ui("One rule per line")} defaultValue={current.rules}/></label>
          <button disabled={busy} className="cm-primary">{ui("Save changes")}</button>
        </form>:modal==='start'?<StartCommunity busy={busy} create={async(name,description)=>{
          if(await send({action:'create',name,description}))go('c/'+name)
        }}/>:modal==='manage'?<Directory list={list} go={go} busy={busy} toggle={toggle}/>:
          <FeedEditor initial={editing} communities={list} save={feed=>{
            const others=custom.filter(f=>f!==editing)
            if(others.some(f=>f.name.toLowerCase()===feed.name.toLowerCase())){warn('Choose a different feed name.');return}
            setCustom([...others,feed]);go('f/'+feed.name)
          }} remove={()=>{setCustom(custom.filter(f=>f!==editing));go('Home')}}/>}
      </ForumDialog>}
    {login&&<AuthDialog close={()=>signIn(false)}/>}
  </main>
}
