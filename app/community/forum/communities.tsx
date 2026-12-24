import { Label } from '../../i18n'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Community } from '../../../lib/community-forum'
import { AccountIcon } from '../../account-icon'
import { CommunityIcon as Icon } from '../icons'
import { cover, FeedIcon, TopicIcon } from './feed'

export type CustomFeed={name:string;topics:string[]}
export type User={name:string;image?:string|null}
type Navigate=(page:string)=>void
type DialogKind='start'|'custom'|'manage'
type JoinProps={community:Community;busy:boolean;toggle:(c:Community)=>void}

export function Join({community:c,busy,toggle}:JoinProps){
  if(c.mine)return <span className="cf-owner"><AccountIcon name="shield"/><Label text="Owner"/></span>
  const guest='guest' in c&&c.guest
  return <button className="cf-follow"  disabled={busy} aria-pressed={c.joined}
    aria-label={(guest?'Follow ':c.joined?'Leave ':'Join ')+c.name} onClick={()=>toggle(c)}>
    {guest?(c.joined?'Following':'Follow'):c.joined?'Joined':'Join'}
  </button>
}

function Group({title,children}:{title:string;children:ReactNode}){
  const [shown,show]=useState(true)
  return <div className="cf-group">
    <h2><button aria-expanded={shown} onClick={()=>show(!shown)}>{title}<AccountIcon name="chevron"/></button></h2>
    {shown&&children}
  </div>
}

export function Sidebar({user,alias,active,go,communities,recent,custom,dialog,login}:{
  user?:User;alias?:string|null;active:string;go:Navigate;communities:Community[];recent:string[];custom:CustomFeed[]
  dialog:(kind:DialogKind)=>void;login:()=>void
}){
  const [account,showAccount]=useState(false)
  const [drawer,open]=useState(false)
  function select(key:string){go(key);open(false)}
  function show(kind:DialogKind){open(false);dialog(kind)}
  const room=(name:string,history=false)=><button key={name} title={'e/'+name} aria-label={history?'Recently visited '+name:name} aria-pressed={active==='c/'+name} onClick={()=>select('c/'+name)}>
    <TopicIcon topic={name}/><span>e/{name}</span>
  </button>
  const joined=communities.filter(c=>c.joined)
  const available=communities.filter(c=>!c.joined)
  return <nav className="cf-nav" aria-label="Forum navigation" data-open={drawer}>
    <div className="cf-account">
      <button className="cf-identity" aria-label="Social account" aria-expanded={account}
        onClick={()=>user?showAccount(!account):login()}>
        {user?.image?<img alt="" src={user.image}/>:<i><AccountIcon name="profile"/></i>}
        <span><strong>{user?.name||'Social account'}</strong><small>{user?alias||'View profile':'Sign in'}</small></span>
        <AccountIcon name="chevron"/>
      </button>
      <button className="cf-mobile-menu" aria-label="Forum menu" aria-expanded={drawer} onClick={()=>open(!drawer)}>
        {drawer?<Icon name="close"/>:<AccountIcon name="grid"/>}
      </button>
      {account&&<div className="cf-profile">
        <a href="/profile"><AccountIcon name="profile"/><Label text="View profile"/></a>
        <button onClick={()=>select('My posts')}><Icon name="forum"/><Label text="My posts"/></button>
        <button onClick={()=>select('My replies')}><Icon name="comment"/><Label text="My replies"/></button>
      </div>}
    </div>
    <div className="cf-primary">
      <button aria-pressed={active==='Home'} onClick={()=>select('Home')}><AccountIcon name="home"/><Label text="Home"/></button>
      <button aria-pressed={active==='Popular'} onClick={()=>select('Popular')}><FeedIcon name="popular"/><Label text="Popular"/></button>
      <button aria-pressed={active==='New'} onClick={()=>select('New')}><FeedIcon name="new"/><Label text="New"/></button>
      <button aria-pressed={active==='Explore'} onClick={()=>select('Explore')}><Icon name="compass"/><Label text="Explore"/></button>
      <button aria-pressed={active==='Saved'} onClick={()=>select('Saved')}><AccountIcon name="save"/><Label text="Saved"/></button>
      <button className="cf-start" onClick={()=>show('start')}><Icon name="plus"/><Label text="Start a community"/></button>
    </div>
    <Group title="Custom feeds">
      <button onClick={()=>show('custom')}><Icon name="plus"/><Label text="Create a custom feed"/></button>
      {custom.map(f=><button key={f.name} aria-pressed={active==='f/'+f.name} onClick={()=>select('f/'+f.name)}>
        <AccountIcon name="tree"/><span>{f.name}</span></button>)}
    </Group>
    {recent.some(n=>active!=='c/'+n)&&<Group title="Recent">{recent.filter(n=>active!=='c/'+n).map(n=>room(n,true))}</Group>}
    <Group title="Communities">
      <button onClick={()=>show('manage')}><AccountIcon name="settings"/><Label text="Manage communities"/></button>
      {joined.map(c=>room(c.name))}
      {available.slice(0,6).map(c=>room(c.name))}
      {available.length>6&&<button onClick={()=>select('Explore')}><Label text="View all communities"/></button>}
    </Group>
  </nav>
}

export function Directory({list,go,busy,toggle}:{list:Community[];go:Navigate;busy:boolean;toggle:JoinProps['toggle']}){
  return <div className="cf-directory">
    {list.map(c=><div key={c.name}>
      <button onClick={()=>go('c/'+c.name)}>
        <TopicIcon topic={c.name}/>
        <span><strong>e/{c.name}</strong><small>{counts(c)}</small></span>
      </button>
      <Join community={c} toggle={toggle} busy={busy}/>
      <p>{c.description}</p>
    </div>)}
    {!list.length&&<p><Label text="No communities found"/></p>}
  </div>
}

function counts(c:Community){
  return c.members+' member'+(c.members===1?'':'s')+' · '+c.posts+' post'+(c.posts===1?'':'s')
}

export function CommunityHeader({community:c,busy,toggle,post}:JoinProps&{post:()=>void}){
  return <header className="cf-room">
    <div style={{backgroundImage:'linear-gradient(90deg,#150c2280,transparent),url('+cover(c.name)+')'}}/>
    <section>
      <TopicIcon topic={c.name}/>
      <h2>e/{c.name}</h2>
      <button className="cm-primary" disabled={busy} onClick={post}><Icon name="plus"/><Label text="New post"/></button>
      <Join community={c} toggle={toggle} busy={busy}/>
    </section>

  </header>
}

export function ForumDialog({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog className="cf-modal" ref={ref} onCancel={close} aria-label={title}>
    <header><h2>{title}</h2><button aria-label="Close" onClick={close}><Icon name="close"/></button></header>
    {children}
  </dialog>
}

export function StartCommunity({create,busy}:{create:(name:string,description:string)=>void;busy:boolean}){
  const [name,setName]=useState('')
  const [description,describe]=useState('')
  return <form className="cf-form" onSubmit={e=>{e.preventDefault();create(name,description.trim())}}>
    <label><Label text="Community name"/>
      <span className="cf-name">e/<input autoFocus required aria-label="Community name" value={name}
        onChange={e=>setName(e.target.value)} placeholder="Cinematography" pattern="[A-Za-z0-9_]{3,24}" maxLength={24}/></span>
    </label>
    <small><Label text="3–24 letters, numbers or underscores. The name is permanent."/></small>
    <label><Label text="Description"/><textarea required value={description} onChange={e=>describe(e.target.value)} rows={3}
      maxLength={240} placeholder="What should people share here?"/></label>
    <small><Label text="Public community · Anyone can read. Signed-in creators can post."/></small>
    <button className="cm-primary" disabled={busy||!description.trim()||!/^[A-Za-z0-9_]{3,24}$/.test(name)}><Label text="Create community"/></button>
  </form>
}

export function FeedEditor({communities,save,initial,remove}:{
  communities:Community[];save:(f:CustomFeed)=>void;initial?:CustomFeed;remove:()=>void
}){
  const [topics,pick]=useState(initial?.topics??[])
  const [name,rename]=useState(initial?.name??'')
  return <form className="cf-form" onSubmit={e=>{e.preventDefault();save({name:name.trim(),topics})}}>
    <input required autoFocus aria-label="Feed name" placeholder="Feed name" value={name} maxLength={36} onChange={e=>rename(e.target.value)}/>
    <small><Label text="Pick communities for your private feed on this browser."/></small>
    {communities.map(c=><label key={c.name} className="cf-choice">
      <input type="checkbox" checked={topics.includes(c.name)}
        onChange={e=>pick(e.target.checked?[...topics,c.name]:topics.filter(n=>n!==c.name))}/>
      <TopicIcon topic={c.name}/>e/{c.name}
    </label>)}
    <div>{initial&&<button type="button" onClick={remove}><Label text="Delete feed"/></button>}
      <button className="cm-primary" disabled={!topics.length||!name.trim()}><Label text="Save feed"/></button></div>
  </form>
}

export function AboutCommunity({community:c,edit}:{community:Community;edit:()=>void}){
  const [copied,mark]=useState(false)
  const [failed,fail]=useState(false)
  async function copy(){
    try{
      await navigator.clipboard.writeText(location.origin+location.pathname+'#c/'+c.name)
      mark(true)
      setTimeout(()=>mark(false),1800)
    }catch{fail(true)}
  }
  return <aside className="cf-about">
    <h2><Label text="About e/"/>{c.name}</h2>
    <p>{c.description}</p>
    <small>{counts(c)} <Label text="· Public"/></small>
    <div><button onClick={copy}><Icon name={copied?'check':'share'}/>{copied?'Copied':'Share community'}</button>
      {c.mine&&<button onClick={edit}><AccountIcon name="settings"/><Label text="Edit"/></button>}</div>
    {failed&&<input aria-label="Community link" value={location.origin+location.pathname+'#c/'+c.name} readOnly onFocus={e=>e.target.select()}/>}
    {c.rules&&<details open><summary><Label text="Community rules"/></summary>
      <ol>{c.rules.split('\n').filter(r=>r.trim()).map((rule,i)=><li key={i}>{rule}</li>)}</ol>
    </details>}
  </aside>
}
