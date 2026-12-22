'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLanguage } from '../language'
import { authClient } from '../../lib/auth-client'
import { collectAssets, libraryPreferences, type LibraryAsset, type Project } from '../assets/library-data'
import { Media } from '../assets/asset-gallery'
import { AuthDialog } from '../auth-dialog'
import { VideoIcon } from '../video/video-media'
import { ProfileEditor, type ProfileDetails } from './profile-editor'
import { socials, SocialIcon } from './socials'

const sections = ['all','projects','shots','posts','achievements'] as const
type Section = typeof sections[number]
type Entry = 'projects'|'shots'|'posts'
type Portfolio = {details:ProfileDetails; projects:string[]; shots:string[]; posts:{id:string;text:string}[]}
const empty:Portfolio = {details:{bio:'',location:'',website:''},projects:[],shots:[],posts:[]}

function Modal({title,close,children}:{title:string;close:()=>void;children:ReactNode}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[])
  return <dialog ref={ref} className="cp-dialog" aria-label={title} onCancel={close}>
    <header><h2>{title}</h2><button aria-label="×" onClick={close}><VideoIcon name="close"/></button></header>{children}
  </dialog>
}

export function CreatorProfile() {
  const {data,isPending} = authClient.useSession()
  const fr = useLanguage()==='fr'
  const [login,setLogin] = useState(false)
  if(isPending) return <main aria-busy="true"/>
  if(!data) return <main className="cp-signin"><h1>{fr?'Ton profil':'Your profile'}</h1>
    <button className="cp-button" onClick={()=>setLogin(true)}>{fr?'Se connecter':'Sign in'}</button>
    {login && <AuthDialog close={()=>setLogin(false)}/>}</main>
  return <PortfolioPage key={data.user.id} user={data.user} fr={fr}/>
}

function TotalSpent({fr}:{fr:boolean}) {
  const [amount,setAmount]=useState<number|null>(null)
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    const request=new AbortController()
    async function read(){
      const response=await fetch('/api/account/billing?part=total-spent',{signal:request.signal,cache:'no-store'})
      if(!response.ok) throw Error()
      const {cents}=await response.json()
      if(!Number.isSafeInteger(cents)||cents<0) throw Error()
      setAmount(cents/100)
    }
    read().catch(()=>{if(!request.signal.aborted)setFailed(true)})
    return ()=>request.abort()
  },[])
  return <span><VideoIcon name="trend"/>{fr?'Total dépensé':'Total spent'} · {amount!==null
    ? new Intl.NumberFormat(fr?'fr-FR':'en-US',{style:'currency',currency:'USD'}).format(amount)
    : failed?(fr?'Indisponible':'Unavailable'):'…'}</span>
}

function PortfolioPage({user,fr}:{user:{id:string;name:string;image?:string|null;createdAt:Date};fr:boolean}) {
  const t=(en:string,french:string)=>fr?french:en
  const labels={all:t('All works','Toutes les créations'),projects:t('Projects','Projets'),shots:'Shots',posts:'Posts',achievements:t('Achievements','Succès')}
  const storageKey='esquisse.portfolio.'+user.id
  const [portfolio,setPortfolio]=useState<Portfolio>(empty)
  const [items,setItems]=useState<LibraryAsset[]>([])
  const [projects,setProjects]=useState<Project[]>([])
  const [members,setMembers]=useState<Record<string,{projects?:string[]}>>({})
  const [loaded,setLoaded]=useState(false)
  const [error,setError]=useState('')
  const [tab,setTab]=useState<Section>('all')
  const [preview,setPreview]=useState(false)
  const [edit,setEdit]=useState(false)
  const [entry,setEntry]=useState<Entry|null>(null)
  const [selection,setSelection]=useState<string[]>([])
  const [post,setPost]=useState('')
  const [shot,setShot]=useState<LibraryAsset|null>(null)
  const [formError,setFormError]=useState('')
  useEffect(()=>{
    let active=true
    const urls:string[]=[]
    async function load(){
      const stored=localStorage.getItem(storageKey)
      if(stored) setPortfolio({...empty,...JSON.parse(stored)})
      const prefs=libraryPreferences(user.id)
      setProjects(prefs.projects);setMembers(prefs.states)
      const rows=await collectAssets(user.id,blob=>{
        const url=URL.createObjectURL(blob)
        if(active) urls.push(url);else URL.revokeObjectURL(url)
        return url
      })
      if(active){setItems(rows.filter(row=>!prefs.states[row.id]?.trash && row.type!=='audio'));setLoaded(true)}
    }
    load().catch(()=>{if(active)setError('Could not load portfolio / Chargement du profil impossible.')})
    return ()=>{active=false;urls.forEach(url=>URL.revokeObjectURL(url))}
  },[user.id,storageKey])
  const persist=(next:Portfolio)=>{localStorage.setItem(storageKey,JSON.stringify(next));setPortfolio(next)}
  function openEditor(){setEdit(true)}
  function openPublish(kind:Entry){setFormError('');setEntry(kind);setSelection(kind==='posts'?[]:portfolio[kind]);setPost('')}
  const shownProjects=projects.filter(p=>portfolio.projects.includes(p.id))
  const shownShots=items.filter(i=>portfolio.shots.includes(i.id))
  const achieved=[{name:t('First project','Premier projet'),done:shownProjects.length>0},{name:t('First shot','Premier shot'),done:shownShots.length>0},{name:t('First post','Premier post'),done:portfolio.posts.length>0}]
  const show=(section:Section)=>tab==='all'||tab===section
  const handle=portfolio.details.username || user.name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,48) || 'creator'
  const hiddenName=preview && !portfolio.details.showName
  const picture=portfolio.details.avatar??user.image
  const editLabel=t('Edit profile','Modifier le profil')
  const publishLabel=t('Publish','Publier')
  return <main className="creator-profile" lang={fr?'fr':'en'}>
    <a className="cp-back" href="/assets">‹ {t('My renders','Mes créations')}</a>
    <div className="cp-layout">
      <aside className="cp-bio">
        <div className="cp-avatar">{picture?<img src={picture} alt=""/>:Array.from(hiddenName?handle:user.name)[0]?.toUpperCase()}</div>
        <h1>{hiddenName?'@'+handle:user.name}</h1>{!hiddenName && <p className="cp-handle">@{handle}</p>}
        {portfolio.details.headline && <p className="cp-headline">{portfolio.details.headline}</p>}
        <dl className="cp-stats">{[t('Followers','Abonnés'),t('Following','Abonnements'),t('Views','Vues'),t('Likes','Mentions J’aime')].map(label=><div key={label}><dt>{label}</dt><dd>0</dd></div>)}</dl>
        <div className="cp-actions">{!preview && <button className="cp-button" onClick={openEditor}><VideoIcon name="prompt"/>{editLabel}</button>}
          <button className="cp-button cp-outline" aria-pressed={preview} aria-label={t('Preview profile','Aperçu du profil')} onClick={()=>setPreview(!preview)}><VideoIcon name="frames"/>{preview && t('Exit preview','Quitter l’aperçu')}</button></div>
        <div className="cp-detail">{portfolio.details.bio?<p>{portfolio.details.bio}</p>:!preview && <button className="cp-bio-prompt" onClick={openEditor}>{t('Tell about yourself','Parle de toi')}<small>{t('Describe your journey and creative style','Décris ton parcours et ton style créatif')}</small></button>}</div>
        <button className="cp-medal" onClick={()=>setTab('achievements')}><VideoIcon name="milestones"/>{labels.achievements}<VideoIcon name="arrow"/></button>
        <div className="cp-meta">
          {portfolio.details.location?<span><VideoIcon name="web"/>{portfolio.details.location}</span>:!preview && <button onClick={openEditor}><VideoIcon name="web"/>{t('Add your location','Ajouter un lieu')}</button>}
          <span><VideoIcon name="calendar"/>{t('Member since','Membre depuis')} {new Date(user.createdAt).toLocaleDateString(fr?'fr-FR':'en-US',{month:'long',year:'numeric'})}</span>
          {portfolio.details.showSpend===true && <TotalSpent fr={fr}/>}
          {socials.map(network=>{
            const value=portfolio.details[network.id]
            if(!value) return null
            const display=<><SocialIcon id={network.id}/>{network.name} · @{value}</>
            if(network.id==='discord') return <span key={network.id}>{display}</span>
            const prefix=network.id==='instagram'?'www.instagram.com/':network.prefix
            return <a key={network.id} href={'https://'+prefix+encodeURIComponent(value)+(network.id==='instagram'?'/':'')} target="_blank" rel="noreferrer">{display}</a>
          })}
          {/^https?:\/\//i.test(portfolio.details.website)?<a href={portfolio.details.website} target="_blank" rel="noreferrer"><VideoIcon name="link"/>{new URL(portfolio.details.website).hostname}</a>:!preview && <button onClick={openEditor}><VideoIcon name="plus"/>{t('Add social link','Ajouter un lien social')}</button>}
        </div>
      </aside>
      <div className="cp-works">
        <header className="cp-toolbar"><nav aria-label={t('Profile sections','Rubriques du profil')}>{sections.map(id=><button key={id} aria-pressed={tab===id} onClick={()=>setTab(id)}>{labels[id]}</button>)}</nav>
          {!preview && <div className="cp-actions"><button className="cp-button" onClick={()=>openPublish(tab==='shots'||tab==='posts'?tab:'projects')}><VideoIcon name="upload"/>{publishLabel}</button><a className="cp-button cp-create" href="/image"><VideoIcon name="plus"/>{t('Create','Créer')}</a></div>}</header>
        {error && <p role="alert">{error}</p>}
        {show('projects') && <section><h2>{labels.projects}</h2>{shownProjects.length?<div className="cp-grid">{shownProjects.map(p=>{
          const cover=items.find(i=>i.type==='image' && members[i.id]?.projects?.includes(p.id))
          return <a className="cp-tile" key={p.id} href={'/assets?section=projects&project='+encodeURIComponent(p.id)}>{cover?<img src={cover.src} alt=""/>:<VideoIcon name="folder"/>}<strong>{p.name}</strong></a>
        })}</div>:<div className="cp-feature"><div className="cp-folder" aria-hidden="true"><i/><b/></div><div><h3>{preview?t('No projects yet','Aucun projet'):t('Ready to show your projects?','Prêt à présenter tes projets ?')}</h3>
          {!preview && <><p>{t('Show a collection from My renders on your profile.','Présente une collection de tes créations sur ton profil.')}</p><button className="cp-button" onClick={()=>openPublish('projects')}>{t('Publish projects','Publier des projets')}<VideoIcon name="arrow"/></button></>}</div></div>}</section>}
        {show('shots') && <section><h2>Shots <small>{shownShots.length}</small></h2>{shownShots.length?<div className="cp-grid">{shownShots.map(item=><button key={item.id} className="cp-tile" aria-label={item.name} onClick={()=>setShot(item)}><Media item={item}/><strong>{item.name}</strong></button>)}</div>:
          <div className="cp-empty"><VideoIcon name="photo"/><span>{t('No shots yet','Aucun shot pour le moment')}</span>{!preview && <button onClick={()=>openPublish('shots')}>{t('Choose shots','Choisir des shots')} ›</button>}</div>}</section>}
        {show('posts') && <section><h2>Posts <small>{portfolio.posts.length}</small></h2>{portfolio.posts.length?portfolio.posts.map(p=><article className="cp-post" key={p.id}>{p.text}</article>):<div className="cp-empty"><VideoIcon name="chatBubble"/><span>{t('No posts yet','Aucun post pour le moment')}</span>{!preview && <button onClick={()=>openPublish('posts')}>{t('Write a post','Écrire un post')} ›</button>}</div>}</section>}
        {tab==='achievements' && <section><h2>{labels.achievements} <small>{achieved.filter(a=>a.done).length} / {achieved.length}</small></h2><div className="cp-achievements">{achieved.map(a=><div key={a.name}><VideoIcon name={a.done?'check':'lock'}/>{a.name}<small>{a.done?t('Earned','Obtenu'):t('Locked','Verrouillé')}</small></div>)}</div></section>}
      </div>
    </div>
    {shot && <Modal title={shot.name} close={()=>setShot(null)}><div className="cp-lightbox"><Media item={shot} preview/></div></Modal>}
    {edit && <ProfileEditor details={portfolio.details} username={handle} accountName={user.name} accountImage={user.image}
      fr={fr} close={()=>setEdit(false)} save={async (name,details)=>{
        const previous=localStorage.getItem(storageKey)
        const next={...portfolio,details}
        localStorage.setItem(storageKey,JSON.stringify(next))
        try {
          if(name!==user.name && (await authClient.updateUser({name})).error) throw Error()
        } catch(error) {
          if(previous===null) localStorage.removeItem(storageKey)
          else localStorage.setItem(storageKey,previous)
          throw error
        }
        setPortfolio(next)
      }}/>}
    {entry && <Modal title={publishLabel} close={()=>setEntry(null)}>
      <div className="cp-tabs">{(['projects','shots','posts'] as const).map(kind=><button key={kind} aria-pressed={entry===kind} onClick={()=>openPublish(kind)}>{labels[kind]}</button>)}</div>
      <form onSubmit={e=>{e.preventDefault();try{
        persist(entry==='posts'?{...portfolio,posts:[{id:crypto.randomUUID(),text:post.trim()},...portfolio.posts]}:{...portfolio,[entry]:selection})
        setTab(entry);setEntry(null)
      }catch{setFormError(t('Could not save changes.','Impossible d’enregistrer les modifications.'))}}}>
        {entry==='posts'?<label>{t('Post text','Texte du post')}<textarea required maxLength={2000} rows={4} value={post} onChange={e=>setPost(e.target.value)}/></label>:
          <div className="cp-choices">{(entry==='projects'?projects:items).map(i=><label key={i.id}><input type="checkbox" checked={selection.includes(i.id)} onChange={e=>setSelection(e.target.checked?[...selection,i.id]:selection.filter(id=>id!==i.id))}/>{i.name}</label>)}
          {(entry==='projects'?!projects.length:!items.length) && <p>{!loaded&&!error?t('Loading…','Chargement…'):t('Your library has no items to select.','Aucun élément à sélectionner dans ta bibliothèque.')} <a href={entry==='projects'?'/assets?section=projects':'/assets'}>{t('Open library','Ouvrir la bibliothèque')} ›</a></p>}</div>}
        <small>{t('Saved to your profile in this browser.','Enregistré sur ton profil dans ce navigateur.')}</small>
        {formError && <p role="alert">{formError}</p>}<button className="cp-button cp-create" disabled={entry==='posts'?!post.trim():!loaded||!(selection.length||portfolio[entry].length)}>{entry==='posts'?publishLabel:t('Save selection','Enregistrer la sélection')}</button>
      </form>
    </Modal>}
  </main>
}
