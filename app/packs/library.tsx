'use client'
import { useCopy } from '../i18n'
import { WipBadge } from '../pending-menu'
import { useEffect, useState } from 'react'
import { authClient } from '../../lib/auth-client'
import { featuredPack, packPath, type PackItem, type PackView, type Resource, type Visibility } from '../../lib/creator-packs'
import { samples } from '../../lib/shot-catalog'
import { AuthDialog } from '../auth-dialog'
import { CommunityIcon as Icon } from '../community/icons'
import { shotPrompt } from '../community/recreate'
import { Catalog } from './catalog'
import { ResourceEditor } from './resources'
import { Share, packs, shotFor, useText, coverOf, countOf } from './common'

type Draft={title:string;author:string;description:string;items:PackItem[];resources:Resource[];visibility:Visibility;cover:string;affiliate:boolean;remixable?:boolean;source?:string}
const draftKey='esquisse.guest-pack'
function Builder({seed,done,cancel,guest,login,draft}:{seed?:string;done:(pack:PackView)=>void;cancel:()=>void;guest:boolean;login:()=>void;draft?:Draft}){
  const ui=useCopy()
  const t=useText()
  const [items,set]=useState<PackItem[]>(()=>draft?.items??(seed?[{shot:seed,prompt:shotPrompt(shotFor(seed))}]:[]))
  const [resources,update]=useState<Resource[]>(draft?.resources??[])
  const [visibility,mode]=useState<Visibility>(draft?.visibility??'unlisted')
  const [affiliate,toggle]=useState(draft?.affiliate??false)
  const [remixable,allow]=useState(draft?.remixable??false)
  const [cover,choose]=useState(draft?.cover??'')
  const empty=!items.length&&!resources.length
  const [busy,wait]=useState(false)
  const [failed,fail]=useState(false)
  return <form className="pk-builder" onSubmit={async e=>{
    e.preventDefault()
    if(busy||empty)return
    const values={...Object.fromEntries(new FormData(e.currentTarget)),resources,visibility,affiliate,remixable:visibility==='public'&&remixable,source:draft?.source,cover:cover||undefined}
    if(guest){
      try{sessionStorage.setItem(draftKey,JSON.stringify({...values,items}))}
      catch{fail(true);return}
      login()
      return
    }
    wait(true);fail(false)
    try{done(await packs<PackView>({action:'create',...values,items}))}
    catch{fail(true);wait(false)}
  }}>
    <div className="pk-head"><h2>{t('Create a pack','Créer un pack')} <WipBadge/></h2><button className="pk-button" type="button" onClick={cancel}>{t('Cancel','Annuler')}</button></div>
    <div className="pk-fields">
      <label>{t('Pack name','Nom du pack')}<input name="title" defaultValue={draft?.title} required maxLength={64} placeholder={ui("After Hours")}/></label>
      <label>{t('Public alias','Pseudo public')}<input name="author" defaultValue={draft?.author} required pattern="[A-Za-z0-9_]{2,24}" maxLength={24} placeholder={ui("studio_01")}/></label>
    </div>
    <label>{t('Description','Description')}<textarea name="description" defaultValue={draft?.description} rows={2} maxLength={220} placeholder={t('What can someone create with this pack?','Que peut-on créer avec ce pack ?')}/></label>
    {draft?.source&&<p>{t('Remix · Keep the resources you need. The original author will be credited.','Remix · Garde les ressources utiles. Le pack indiquera son auteur d’origine.')}</p>}
    <ResourceEditor rows={resources} update={update}/>
    <div className="pk-head"><h3>{t('Shot references','Références Shots')}</h3><small>{items.length} / 6</small></div>
    <small>{t('Optional. Pick references in the order you want.','Facultatif. Sélectionne les plans dans l’ordre.')}</small>
    <div className="pk-pick">{samples.map(s=>{
      const index=items.findIndex(i=>i.shot===s.id)
      return <button type="button" key={s.id} aria-label={s.name} title={s.name} aria-pressed={index!==-1} disabled={index===-1&&items.length>=6}
        onClick={()=>set(index===-1?[...items,{shot:s.id,prompt:shotPrompt(s)}]:items.filter(i=>i.shot!==s.id))}>
        <img src={s.image} alt=""/>{index!==-1?<b>{index+1}</b>:s.video&&<Icon name="play"/>}
      </button>
    })}</div>
    {items.map(({shot,prompt},i)=><label key={shot}>{i+1}. {shotFor(shot).name}
      <textarea required maxLength={1200} rows={3} value={prompt} onChange={e=>set(items.map(x=>x.shot===shot?{shot,prompt:e.target.value}:x))}/>
    </label>)}
    <div className="pk-fields">
      <label>{t('Cover','Couverture')}
        <select value={cover} onChange={e=>choose(e.target.value)}>
          <option value="">{t('Automatic','Automatique')}</option>
          {samples.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label>{t('Visibility','Visibilité')}<select value={visibility} onChange={e=>mode(e.target.value as Visibility)}>
        <option value="unlisted">{t('Unlisted','Non répertorié')}</option>
        <option value="public">{t('Community Packs','Packs de la communauté')}</option>
        <option value="private">{t('Private','Privé')}</option>
      </select></label>
    </div>
    <div className="pres-publish"><img alt="" src={shotFor(cover||items[0]?.shot||'chrome').image}/>
      <div><small>{visibility==='private'?t('Only you can open this pack.','Toi seul peux ouvrir ce pack.'):
        visibility==='public'?t('Anyone can find your pack and its contents in Community Packs.','Ton pack et son contenu seront visibles dans la communauté.'):
        t('Anyone with the link can view your pack.','Toute personne disposant du lien pourra accéder au pack.')}</small>
        {visibility==='public'&&<label><input type="checkbox" checked={remixable} onChange={e=>allow(e.target.checked)}/>{t('Allow remixes with credit','Autoriser les remix avec mention de l’auteur')}</label>}
        <label><input type="checkbox" checked={affiliate} onChange={e=>toggle(e.target.checked)}/>{t('Simulate affiliate referrals','Simuler les parrainages affiliés')}</label>
      </div>
    </div>
    {failed&&<p role="alert">{t('Check your fields, alias and source permissions. The names lumen and esquisse are reserved.','Vérifie les champs, le pseudo et les autorisations du pack source. Les noms lumen et esquisse sont réservés.')}</p>}
    <button className="pk-primary" disabled={busy||empty||resources.some(r=>!r.title.trim()||!r.body.trim())||items.some(x=>!x.prompt.trim())}><Icon name="share"/>{guest?t('Sign in to share','Me connecter pour partager'):visibility==='public'?t('Publish pack','Publier le pack'):visibility==='private'?t('Save privately','Enregistrer en privé'):t('Create share link','Créer le lien de partage')}</button>
  </form>
}

export function PackLibrary({dashboard=false}:{dashboard?:boolean}){
  const ui=useCopy()
  const t=useText()
  const {data,isPending}=authClient.useSession()
  const [auth,login]=useState(false)
  const [list,update]=useState<PackView[]>([])
  const [catalog,load]=useState<PackView[]>([])
  const [personal,open]=useState(dashboard)
  const [building,build]=useState(false)
  const [seed,choose]=useState<string>()
  const [draft,restore]=useState<Draft>()
  const [error,fail]=useState(false)
  const user=data?.user.id
  useEffect(()=>{
    if(isPending)return
    let active=true
    function sync(){open(dashboard||location.hash==='#library')}
    sync()
    window.addEventListener('hashchange',sync)
    const params=new URLSearchParams(location.search)
    const from=params.get('shot')
    const remix=params.get('remix')
    let resumed=false
    if(from&&samples.some(s=>s.id===from)){choose(from);build(true)}
    try{
      const cached=sessionStorage.getItem(draftKey)
      if(cached&&user){
        const saved=JSON.parse(cached) as Draft
        if(Array.isArray(saved.items)&&saved.items.every(i=>samples.some(s=>s.id===i.shot))){
          restore(saved);build(true);resumed=true
        }
        sessionStorage.removeItem(draftKey)
      }
    }catch{}
    if(remix&&!dashboard&&!resumed){
      packs<PackView>(undefined,remix).then(({pack,visibility})=>{
        if(!active)return
        if(visibility!=='public'||!pack.remixable)return fail(true)
        restore({title:(pack.title+' · Remix').slice(0,64),author:'',description:pack.description,
          items:pack.items,resources:pack.resources??[],source:pack.id,cover:pack.cover??'',
          affiliate:false,visibility:'private'})
        build(true)
      }).catch(()=>{if(active)fail(true)})
    }
    if(!dashboard)fetch('/api/packs?catalog=1',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(v=>{if(active)load(v)}).catch(()=>{if(active)fail(true)})
    if(user)packs<PackView[]>().then(v=>{if(active)update(v)}).catch(()=>{if(active)fail(true)})
    else update([])
    return ()=>{active=false;window.removeEventListener('hashchange',sync)}
  },[user,isPending,dashboard])
  function finish(){
    build(false);choose(undefined);restore(undefined)
    try{sessionStorage.removeItem(draftKey)}catch{}
    if(!dashboard)history.replaceState(null,'',personal?'/packs#library':'/packs')
  }
  if(building)return <div className="pk">
    {auth&&<AuthDialog returnTo={dashboard?"/affiliate/dashboard#packs":undefined} close={()=>login(false)}/>}
    <Builder key={draft?'restored':'new'} guest={!user} login={()=>login(true)} draft={draft} seed={seed} cancel={finish} done={view=>{
    syncView(view);finish();showLibrary();window.scrollTo(0,0)
  }}/></div>
  function showLibrary(){if(!dashboard)location.hash='library';open(true)}
  function syncView(view:PackView){
    const others=(rows:PackView[])=>rows.filter(r=>r.pack.id!==view.pack.id)
    update(rows=>view.favorite||view.saved||view.mine?[view,...others(rows)]:others(rows))
    load(rows=>view.visibility!=='public'?others(rows):rows.some(v=>v.pack.id===view.pack.id)?
      rows.map(v=>v.pack.id===view.pack.id?view:v):[view,...rows])
  }
  if(!personal)return <>
    <Catalog rows={catalog} library={list} create={()=>build(true)} personal={showLibrary} signed={!!user} login={()=>login(true)} change={syncView} failed={()=>fail(true)}/>
    {error&&<p role="alert">{t('Unable to load packs. Please retry.','Impossible de charger les packs. Réessaie.')}</p>}
    {auth&&<AuthDialog close={()=>login(false)}/>}
  </>
  const owned=list.filter(v=>v.saved||v.mine)
  const saved=owned.some(v=>v.pack.id==='lumen')
  return <div className="pk">
    <a className="pk-end" href="/packs">← {t('Community Packs','Packs de la communauté')}</a>
    <div className="pk-head">
      {dashboard?<h2>{t('Your collection','Ta collection')}</h2>:<h1>{t('My library','Ma bibliothèque')} <WipBadge/></h1>}
      <button className="pk-primary" disabled={isPending} onClick={()=>build(true)}><Icon name="plus"/>{t('Create pack','Créer un pack')}</button>
    </div>
    <p>{t('Bundle shots and prompts in a single link. Import a pack for free, then open any shot in Studio.','Regroupe tes plans et tes prompts dans un lien. Importe un pack gratuitement et ouvre chaque plan dans le Studio.')}</p>
    {!user&&!isPending&&<button className="pk-button" onClick={()=>login(true)}>{t('Sign in to see my packs','Me connecter pour retrouver mes packs')} <Icon name="right"/></button>}
    {error&&<p role="alert">{t('Could not update your packs. Reload to try again.','Actualisation impossible. Recharge la page.')}</p>}
    {owned.map(({pack,mine,shared,imports,referrals,visibility,affiliate})=><article key={pack.id} className="pk-card">
      <a href={packPath(pack.id)}><img src={coverOf(pack)} alt=""/>
        <div><small>{mine?t('Created','Créé'):t('Imported','Importé')} · @{pack.author} · {countOf(pack)} {t('items','éléments')}</small>
          <h3>{pack.title}</h3>
          {mine&&<small>{imports} {ui("imports")} {affiliate&&<>· {referrals} {t('simulated referrals','parrainages simulés')}</>}</small>}</div>
      </a>
      <div className="pk-row">
        {shared&&<Share id={pack.id}/>}
        {mine&&<select aria-label={t('Visibility','Visibilité')} value={visibility} onChange={async e=>{
          try{syncView(await packs<PackView>({action:'visibility',id:pack.id,visibility:e.target.value}))}catch{fail(true)}
        }}>
          <option value="public">{t('Community Packs','Packs de la communauté')}</option>
          <option value="unlisted">{t('Unlisted','Non répertorié')}</option>
          <option value="private">{t('Private','Privé')}</option>
        </select>}
        {mine&&<button className="pk-button" onClick={async()=>{
          try{
            const next=await packs<PackView>({action:'share',id:pack.id,shared:!shared})
            syncView(next)
          }catch{fail(true)}
        }}>{shared?t('Disable link','Désactiver le lien'):t('Enable link','Activer le lien')}</button>}
        <a className="pk-button" href={packPath(pack.id)}>{t('Open','Ouvrir')}<Icon name="open"/></a>
      </div>
    </article>)}
    {list.some(v=>v.mine)&&<small>{t('Disabling a link stops new imports. Existing copies stay accessible.','Désactiver un lien bloque les nouveaux imports. Les copies existantes restent accessibles.')}</small>}
    {(!saved||dashboard)&&<div className="pk-feature">
      <small>@lumen · {t('Example pack','Exemple de pack')}</small><h2>{featuredPack.title}</h2>
      <p>{t('Four shots, a music prompt and a director’s brief.','Quatre plans, un prompt musical et un brief.')}</p>
      <div className="pk-row"><a href="/r/lumen" className="pk-button">{t('View pack','Voir le pack')} <Icon name="right"/></a><Share id="lumen"/></div>
    </div>}
    {!dashboard&&<a className="pk-end" href="/affiliate/dashboard#packs">{t('Partner dashboard','Tableau de bord affilié')} ↗</a>}
    {auth&&<AuthDialog returnTo={dashboard?"/affiliate/dashboard#packs":undefined} close={()=>login(false)}/>}
  </div>
}
