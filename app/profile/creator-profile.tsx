'use client'
import { useCopy } from '../i18n'

import { useDisplay } from '../display-currency'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLanguage } from '../language'
import { authClient } from '../../lib/auth-client'
import { collectAssets, libraryPreferences, type LibraryAsset, type Project } from '../assets/library-data'
import { Media } from '../assets/asset-gallery'
import { AuthDialog } from '../auth-dialog'
import { VideoIcon } from '../video/video-media'
import { profileUsername } from './username'
import { ProfileEditor, type ProfileDetails } from './profile-editor'
import { SocialLinks, hasSocialLinks } from './socials'

const sections = ['all','projects','shots','achievements'] as const
type Section = typeof sections[number]
type Entry = 'projects'|'shots'
type Portfolio = {details:ProfileDetails; projects:string[]; shots:string[]}
const empty:Portfolio = {details:{bio:'',location:'',website:''},projects:[],shots:[]}

function Modal({title,close,children}:{title:string;close:()=>void;children:ReactNode}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[])
  return <dialog ref={ref} className="cp-dialog" aria-label={title} onCancel={close}>
    <header><h2>{title}</h2><button aria-label="×" onClick={close}><VideoIcon name="close"/></button></header>{children}
  </dialog>
}

export function CreatorProfile() {
  const ui=useCopy()
  const {data,isPending} = authClient.useSession()
  const fr = useLanguage()==='fr'
  const [login,setLogin] = useState(false)
  if(isPending) return <main aria-busy="true"/>
  if(!data) return <main className="cp-signin"><h1>{ui('Your profile','Ton profil')}</h1>
    <button className="cp-button" onClick={()=>setLogin(true)}>{ui('Sign in','Se connecter')}</button>
    {login && <AuthDialog close={()=>setLogin(false)}/>}</main>
  return <PortfolioPage key={data.user.id} user={data.user} fr={fr}/>
}

function DetailIcon({kind}:{kind:'location'|'calendar'|'wallet'}) {
  const paths={
    location:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    calendar:'M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z M7 3v4m10-4v4M3 10h18M8 15h2',
    wallet:'M20 8H5a2 2 0 0 1 0-4h13v4M3 6v12a2 2 0 0 0 2 2h15V8m0 4h-4a2 2 0 0 0 0 4h4'
  }
  return <svg className="cp-detail-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[kind]}/></svg>
}

function ProfileLocation({value,fr,preview,save}:{value:string;fr:boolean;preview:boolean;save:(value:string)=>void}) {
  const [editing,setEditing]=useState(false)
  const [failed,setFailed]=useState(false)
  const t=useCopy()
  const label=t('Location','Lieu')
  const icon=<DetailIcon kind="location"/>
  if(preview)return value?<div className="cp-fact">{icon}{label}<strong>{value}</strong></div>:null
  if(!editing)return <button className="cp-fact cp-location" onClick={()=>{setFailed(false);setEditing(true)}}>
    {icon}{value?<>{label}<strong>{value}</strong></>:t('Add your location','Ajouter un lieu')}
    {value && <VideoIcon name="prompt"/>}
  </button>
  return <form className="cp-location-form" onKeyDown={e=>{if(e.key==='Escape')setEditing(false)}} onSubmit={e=>{
    e.preventDefault()
    const location=String(new FormData(e.currentTarget).get('location')??'').trim()
    try{save(location);setEditing(false)}catch{setFailed(true)}
  }}>
    <input autoFocus aria-label={label} name="location" autoComplete="address-level2" maxLength={80} defaultValue={value} placeholder={t('City, country','Ville, pays')}/>
    <button type="button" aria-label={t('Cancel','Annuler')} onClick={()=>setEditing(false)}><VideoIcon name="close"/></button>
    <button aria-label={t('Save location','Enregistrer le lieu')}><VideoIcon name="check"/></button>
    {failed&&<small role="alert">{t('Could not save location.','Impossible d’enregistrer le lieu.')}</small>}
  </form>
}

function TotalSpent({fr}:{fr:boolean}) {
  const ui=useCopy()
  const fx=useDisplay()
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
  return <div className="cp-fact cp-spend"><DetailIcon kind="wallet"/>{ui('Total spent','Total dépensé')} <strong>{amount!==null
    ? fx.cents(Math.round(amount*100))
    : failed?(ui('Unavailable','Indisponible')):'…'}</strong></div>
}

function PortfolioPage({user,fr}:{user:{id:string;name:string;image?:string|null;createdAt:Date};fr:boolean}) {
  const locale=useLanguage()
  const t=useCopy()
  const labels={all:t('All works','Toutes les créations'),projects:t('Projects','Projets'),shots:'Shots',achievements:t('Achievements','Succès')}
  const storageKey='esquisse.portfolio.'+user.id
  const [portfolio,setPortfolio]=useState<Portfolio>(empty)
  const [items,setItems]=useState<LibraryAsset[]>([])
  const [projects,setProjects]=useState<Project[]>([])
  const [members,setMembers]=useState<Record<string,{projects?:string[]}>>({})
  const [loaded,setLoaded]=useState(false)
  const [error,setError]=useState('')
  const [tab,setTab]=useState<Section>('all')
  const [preview,setPreview]=useState(false)
  const [edit,setEdit]=useState<'profile'|'socials'|null>(null)
  const [entry,setEntry]=useState<Entry|null>(null)
  const [selection,setSelection]=useState<string[]>([])
  const [shot,setShot]=useState<LibraryAsset|null>(null)
  const [formError,setFormError]=useState('')
  useEffect(()=>{
    let active=true
    const urls:string[]=[]
    async function load(){
      const stored=localStorage.getItem(storageKey)
      const saved:Portfolio=stored?{...empty,...JSON.parse(stored)}:empty
      setPortfolio(saved)
      if(location.hash==='#publish-shot'){
        setTab('shots');setSelection(saved.shots);setEntry('shots')
        history.replaceState(history.state,'',location.pathname+location.search)
      }
      const prefs=libraryPreferences(user.id)
      setProjects(prefs.projects);setMembers(prefs.states)
      const rows=await collectAssets(user.id,blob=>{
        const url=URL.createObjectURL(blob)
        if(active) urls.push(url);else URL.revokeObjectURL(url)
        return url
      })
      if(active){setItems(rows.filter(row=>!prefs.states[row.id]?.trash && row.type!=='audio'));setLoaded(true)}
    }
    load().catch(()=>{if(active)setError(t("Could not load portfolio / Chargement du profil impossible."))})
    return ()=>{active=false;urls.forEach(url=>URL.revokeObjectURL(url))}
  },[user.id,storageKey])
  const persist=(next:Portfolio)=>{localStorage.setItem(storageKey,JSON.stringify(next));setPortfolio(next)}
  function openEditor(){setEdit('profile')}
  function openPublish(kind:Entry){setFormError('');setEntry(kind);setSelection(portfolio[kind])}
  const shownProjects=projects.filter(p=>portfolio.projects.includes(p.id))
  const shownShots=items.filter(i=>portfolio.shots.includes(i.id))
  const achieved=[{name:t('First project','Premier projet'),done:shownProjects.length>0},{name:t('First shot','Premier shot'),done:shownShots.length>0},{name:t('First link','Premier lien'),done:hasSocialLinks(portfolio.details)}]
  const show=(section:Section)=>tab==='all'||tab===section
  const handle=profileUsername(user.name,portfolio.details.username)
  const hiddenName=preview && !portfolio.details.showName
  const picture=portfolio.details.avatar??user.image
  const editLabel=t('Edit profile','Modifier le profil')
  const publishLabel=t('Publish','Publier')
  return <main className="creator-profile" >
    <div className="cp-cover"><a className="cp-back" href="/assets"><VideoIcon name="arrow"/>{t('My renders','Mes créations')}</a></div>
    <div className="cp-layout">
      <aside className="cp-bio">
        <div className="cp-avatar">{picture?<img src={picture} alt=""/>:Array.from(hiddenName?handle:user.name)[0]?.toUpperCase()}</div>
        <h1>{hiddenName?'@'+handle:user.name}</h1>{!hiddenName && <p className="cp-handle">@{handle}</p>}
        {portfolio.details.headline && <p className="cp-headline">{portfolio.details.headline}</p>}
        <dl className="cp-stats">{[t('Followers','Abonnés'),t('Following','Abonnements'),t('Views','Vues'),t('Likes','Mentions J’aime')].map(label=><div key={label}><dt>{label}</dt><dd>0</dd></div>)}</dl>
        <div className="cp-actions">{!preview && <button className="cp-button" onClick={openEditor}><VideoIcon name="prompt"/>{editLabel}</button>}
          <button className="cp-button cp-outline" aria-pressed={preview} aria-label={t('Preview profile','Aperçu du profil')} onClick={()=>setPreview(!preview)}><VideoIcon name="eye"/>{preview && t('Exit preview','Quitter l’aperçu')}</button></div>
        <SocialLinks details={portfolio.details} fr={fr} preview={preview} edit={()=>setEdit('socials')}/>
        <div className="cp-detail">{portfolio.details.bio?<p>{portfolio.details.bio}</p>:!preview && <button className="cp-bio-prompt" onClick={openEditor}>{t('Tell about yourself','Parle de toi')}<small>{t('Describe your journey and creative style','Décris ton parcours et ton style créatif')}</small></button>}</div>
        <button className="cp-medal" onClick={()=>setTab('achievements')}><VideoIcon name="milestones"/>{labels.achievements}<VideoIcon name="arrow"/></button>
        <div className="cp-meta">
          <ProfileLocation value={portfolio.details.location} preview={preview} fr={fr}
            save={location=>persist({...portfolio,details:{...portfolio.details,location}})}/>
          <div className="cp-fact"><DetailIcon kind="calendar"/>{t('Member since','Membre depuis')} <strong>{new Date(user.createdAt).toLocaleDateString(locale,{month:'long',year:'numeric'})}</strong></div>
          {portfolio.details.showSpend===true && <TotalSpent fr={fr}/>}
        </div>
      </aside>
      <div className="cp-works">
        <header className="cp-toolbar"><nav aria-label={t('Profile sections','Rubriques du profil')}>{sections.map(id=><button key={id} aria-pressed={tab===id} onClick={()=>setTab(id)}>{labels[id]}</button>)}</nav>
          {!preview && <div className="cp-actions"><button className="cp-button" onClick={()=>openPublish(tab==='shots'?'shots':'projects')}><VideoIcon name="upload"/>{publishLabel}</button><a className="cp-button cp-create" href="/image"><VideoIcon name="plus"/>{t('Create','Créer')}</a></div>}</header>
        {error && <p role="alert">{error}</p>}
        {show('projects') && <section><h2>{labels.projects} <small>{shownProjects.length}</small></h2>{shownProjects.length?<div className="cp-grid">{shownProjects.map(p=>{
          const cover=items.find(i=>i.type==='image' && members[i.id]?.projects?.includes(p.id))
          return <a className="cp-tile" key={p.id} href={'/assets?section=projects&project='+encodeURIComponent(p.id)}>{cover?<img src={cover.src} alt=""/>:<VideoIcon name="folder"/>}<strong>{p.name}</strong></a>
        })}</div>:<div className="cp-feature"><div className="cp-folder" aria-hidden="true"><i/><b/></div><div><h3>{preview?t('No projects yet','Aucun projet'):t('Showcase your projects','Présente tes projets')}</h3>
          {!preview && <><p>{t('Pick a collection from My renders to feature here.','Choisis une collection dans Mes créations.')}</p><button className="cp-button" onClick={()=>openPublish('projects')}>{t('Publish projects','Publier des projets')}<VideoIcon name="arrow"/></button></>}</div></div>}</section>}
        {show('shots') && <section><h2>{t("Shots")} <small>{shownShots.length}</small></h2>{shownShots.length?<div className="cp-grid">{shownShots.map(item=><button key={item.id} className="cp-tile" aria-label={item.name} onClick={()=>setShot(item)}><Media item={item}/><strong>{item.name}</strong></button>)}</div>:
          <div className="cp-feature cp-shots"><div className="cp-stack" aria-hidden="true"><i/><b/></div><div>
            <h3>{preview?t('No shots yet','Aucun shot pour le moment'):t('Share your best shots','Partage tes meilleurs shots')}</h3>
            {!preview && <><p>{t('Choose individual images or videos from your library.','Sélectionne des images ou des vidéos dans ta bibliothèque.')}</p>
              <button className="cp-button" onClick={()=>openPublish('shots')}>{t('Choose shots','Choisir des shots')}<VideoIcon name="arrow"/></button></>}</div></div>}</section>}
        {tab==='achievements' && <section><h2>{labels.achievements} <small>{achieved.filter(a=>a.done).length} / {achieved.length}</small></h2><div className="cp-achievements">{achieved.map(a=><div key={a.name}><VideoIcon name={a.done?'check':'lock'}/>{a.name}<small>{a.done?t('Earned','Obtenu'):t('Locked','Verrouillé')}</small></div>)}</div></section>}
      </div>
    </div>
    {shot && <Modal title={shot.name} close={()=>setShot(null)}><div className="cp-lightbox"><Media item={shot} preview/></div></Modal>}
    {edit && <ProfileEditor socialsOnly={edit==='socials'} details={portfolio.details} username={handle} accountName={user.name} accountImage={user.image}
      fr={fr} close={()=>setEdit(null)} save={async (name,details)=>{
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
      <div className="cp-tabs">{(['projects','shots'] as const).map(kind=><button key={kind} aria-pressed={entry===kind} onClick={()=>openPublish(kind)}>{labels[kind]}</button>)}</div>
      <form onSubmit={e=>{e.preventDefault();try{
        persist({...portfolio,[entry]:selection})
        setTab(entry);setEntry(null)
      }catch{setFormError(t('Could not save changes.','Impossible d’enregistrer les modifications.'))}}}>
          <div className="cp-choices">{(entry==='projects'?projects:items).map(i=><label key={i.id}><input type="checkbox" checked={selection.includes(i.id)} onChange={e=>setSelection(e.target.checked?[...selection,i.id]:selection.filter(id=>id!==i.id))}/>{i.name}</label>)}
          {(entry==='projects'?!projects.length:!items.length) && <p>{!loaded&&!error?t('Loading…','Chargement…'):t('Your library has no items to select.','Aucun élément à sélectionner dans ta bibliothèque.')} <a href={entry==='projects'?'/assets?section=projects':'/assets'}>{t('Open library','Ouvrir la bibliothèque')} ›</a></p>}</div>
        <small>{t('Saved to your profile in this browser.','Enregistré sur ton profil dans ce navigateur.')}</small>
        {formError && <p role="alert">{formError}</p>}<button className="cp-button cp-create" disabled={!loaded||!(selection.length||portfolio[entry].length)}>{t('Save selection','Enregistrer la sélection')}</button>
      </form>
    </Modal>}
  </main>
}
