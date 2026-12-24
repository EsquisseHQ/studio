'use client'
import { useCopy } from '../i18n'
import { WipBadge } from '../pending-menu'
import { useEffect, useRef, useState } from 'react'
import { authClient } from '../../lib/auth-client'
import { type PackView, type PackItem } from '../../lib/creator-packs'
import { AuthDialog } from '../auth-dialog'
import { CommunityIcon as Icon } from '../community/icons'
import {ResourceRow} from './resources'
import { Share, packs, shotFor, useText, coverOf, countOf } from './common'

function Preview({item,id,enabled,close,claim,busy}:{item:PackItem;id:string;enabled:boolean;close:()=>void;claim:()=>void;busy:boolean}){
  const ui=useCopy()
  const dialog=useRef<HTMLDialogElement>(null)
  const t=useText()
  const shot=shotFor(item.shot)
  const [copied,set]=useState(false)
  useEffect(()=>{dialog.current?.showModal()},[])
  const studio=shot.video?'Video Studio':'Image Studio'
  return <dialog className="pk-dialog" ref={dialog} onClose={close} aria-label={shot.name} onClick={e=>{if(e.target===dialog.current)close()}}>
    <div className="pk-preview">
      <button className="pk-dismiss" aria-label={t('Close','Fermer')} onClick={close}><Icon name="close"/></button>
      {shot.video?<video src={shot.video} poster={shot.image} controls playsInline autoPlay muted loop/>:<img src={shot.image} alt={shot.name}/>}
      <div>
        <small>{studio} · {shot.ratio.replace('/',':')}{shot.video?' · '+shot.seconds+'s':''}</small>
        <h2>{shot.name}</h2><p>{item.prompt}</p>
        <div className="pk-row">
          {enabled?<a className="pk-primary" href={(shot.video?'/video':'/image')+'#recreate='+shot.id+'&pack='+id}>
            <Icon name="open"/>{t('Open in ','Ouvrir dans ')}{studio}</a>:
            <button disabled={busy} className="pk-primary" onClick={()=>{close();claim()}}><Icon name="download"/>{t('Import free pack','Importer le pack gratuit')}</button>}
          <button className="pk-button" onClick={async()=>{
            try{await navigator.clipboard.writeText(item.prompt);set(true)}
            catch{const range=document.createRange();range.selectNodeContents(dialog.current!.querySelector('p')!);window.getSelection()?.removeAllRanges();window.getSelection()?.addRange(range)}
          }}><Icon name={copied?'check':'copy'}/>{copied?t('Copied','Copié'):t('Copy prompt','Copier le prompt')}</button>
        </div>
        <small>{t('Reference by ','Référence de ')}{shot.source}{shot.credits&&<> · <a href={shot.credits}>{ui("Credits ↗")}</a></>}</small>
      </div>
    </div>
  </dialog>
}

export function PackLanding({id}:{id:string}){
  const ui=useCopy()
  const t=useText()
  const {data,isPending}=authClient.useSession()
  const [view,show]=useState<PackView>()
  const [error,setError]=useState(false)
  const [login,signIn]=useState(false)
  const [busy,wait]=useState(false)
  const [selected,select]=useState<PackItem>()
  const user=data?.user.id
  useEffect(()=>{
    if(isPending)return
    let active=true
    show(undefined);setError(false)
    packs<PackView>(undefined,id).then(result=>{if(active)show(result)}).catch(()=>{if(active)setError(true)})
    return ()=>{active=false}
  },[user,id,isPending])
  async function claim(){
    wait(true);setError(false)
    const key='esquisse.pack.intent.'+id
    try{
      if(!user){
        if(view?.affiliate){
          const {intent}=await packs<{intent:string}>({action:'begin',id})
          try{sessionStorage.setItem(key,intent)}catch{}
        }
        signIn(true)
      }else{
        let intent:string|undefined
        try{intent=sessionStorage.getItem(key)??undefined}catch{}
        show(await packs<PackView>({action:'import',id,intent}))
        try{sessionStorage.removeItem(key)}catch{}
      }
    }catch{setError(true)}finally{wait(false)}
  }
  async function react(action:'follow'|'favorite',enabled:boolean){
    if(!user)return signIn(true)
    wait(true)
    try{show(await packs<PackView>({action,id,enabled}))}catch{setError(true)}finally{wait(false)}
  }
  if(!view)return <main className="pk pk-page" aria-live="polite">{error?<><h1>{t('Pack unavailable','Pack indisponible')}</h1><a href="/packs">{ui("Packs →")}</a></>:t('Loading pack…','Chargement du pack…')}</main>
  const {pack,mine,saved,shared}=view
  const ready=mine||saved
  return <main className="pk pk-page">
    <nav className="pk-crumb"><a href="/packs"><Icon name="left"/>{ui("Packs")} <WipBadge/></a>
      <div className="pk-row">
        {!mine&&<button className="pk-button" disabled={busy} aria-pressed={!!view.following} onClick={()=>react('follow',!view.following)}>
          <Icon name={view.following?'check':'plus'}/>{view.following?t('Following','Abonné'):t('Follow','Suivre')} @{pack.author}
        </button>}
        <button className="pk-button pcat-save" disabled={busy} aria-label={t('Favorite','Favori')} aria-pressed={!!view.favorite} onClick={()=>react('favorite',!view.favorite)}><Icon name="heart"/></button>
        {view.visibility==='public'&&pack.remixable&&<a className="pk-button" href={'/packs?remix='+id}><Icon name="recreate"/>{ui("Remix")}</a>}
        {shared&&<Share id={id}/>}
      </div>
    </nav>
    <section className="pk-hero">
      <div className="pk-intro">
        <div className="pk-owner">{id==='lumen'?<img src="/studies/portrait.webp" alt=""/>:<Icon name="packs"/>}@{pack.author}<span>·</span> {ui("Pack")}</div>
        <h1>{pack.title}</h1>
        {pack.source&&<small>{t('Remixed from','Remix de')} {pack.source.title} · @{pack.source.author}</small>}
        {pack.description&&<p>{id==='lumen'?t(pack.description,'Une nuit en quatre plans. Du flash d’un portrait aux reflets du chrome, suis un coupé blanc jusqu’au bord de l’eau.'):pack.description}</p>}
        <div className="pk-row">
          {ready?<a href="#shots" className="pk-primary"><Icon name="check"/>{mine?t('Explore my pack','Voir mon pack'):t('In my library','Dans ma bibliothèque')}</a>:
            <button className="pk-primary" disabled={busy} onClick={claim}><Icon name="download"/>{t('Import free pack','Importer le pack gratuit')}</button>}
          {ready?<a href="/packs#library" className="pk-button">{t('My packs','Mes packs')} <Icon name="right"/></a>:<a href="#shots" className="pk-button">{t('Preview','Aperçu')} <Icon name="down"/></a>}
        </div>
        <small role="status">{saved?t('Saved in My renders → Packs. Choose a resource below.','Enregistré dans My renders → Packs. Choisis une ressource ci-dessous.'):mine?t('Your pack','Ton pack'):t('Free import · No card required','Import gratuit · Sans carte bancaire')}</small>
        {error&&<p role="alert">{t('Import failed. Reload the page and retry.','Import impossible. Recharge la page et réessaie.')}</p>}
      </div>
      <div className="pk-fan" aria-hidden="true">{[...new Set([coverOf(pack),...pack.items.map(item=>shotFor(item.shot).image)])].slice(0,3).reverse().map(src=><img key={src} src={src} alt=""/>)}</div>
    </section>
    <section id="shots" className="pk-shots">
      <div className="pk-head"><h2>{t('Inside the pack','Dans le pack')} <span>{countOf(pack)}</span></h2>
      {!!pack.items.length&&<small>{t('Each shot includes a prompt, reference and settings.','Chaque plan inclut un prompt, une référence et des réglages.')}</small>}</div>
      {!!pack.items.length&&<div className="pk-grid">{pack.items.map((item,i)=>{
        const shot=shotFor(item.shot)
        return <button key={shot.id} onClick={()=>select(item)} className="pk-shot">
          <img alt="" src={shot.image}/><span><Icon name={shot.video?'play':'image'}/>{shot.video?shot.seconds+'s':ui("Image")}</span>
          <div><small>0{i+1}</small><strong>{shot.name}</strong><Icon name="expand"/></div>
        </button>
      })}</div>}
      <div className="pres-list">{pack.resources?.map((resource,i)=><ResourceRow key={i} resource={resource} ready={ready} claim={claim}/>)}</div>
      <p className="pk-foot">{t('Importing never starts a generation. Check the price in Studio before you generate.','L’import ne lance aucune génération. Vérifie le prix dans le Studio avant de générer.')} <a href="/pricing">{t('View pricing','Voir les tarifs')} ↗</a></p>
      {view.affiliate&&<small>{t('Affiliate preview · A new account created through this pack can be linked to its creator. No commission is paid in the pilot.','Affiliation simulée · Un nouveau compte créé depuis ce pack peut être associé au créateur. Aucune commission versée pendant le pilote.')}</small>}
    </section>
    {selected&&<Preview item={selected} id={id} enabled={ready} close={()=>select(undefined)} claim={claim} busy={busy}/>}
    {login&&<AuthDialog create close={()=>signIn(false)}/>}
  </main>
}
