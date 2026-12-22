import { useEffect, useRef, useState } from 'react'
import { VideoIcon } from '../video/video-media'
import { importImage } from '../image/reference-library'
import { socials, SocialIcon, type SocialId } from './socials'
import './profile-editor.css'

export type ProfileDetails = {
  bio:string; location:string; website:string; username?:string; headline?:string
  avatar?:string; showName?:boolean; showSpend?:boolean
} & Partial<Record<SocialId,string>>
const portraits=['iris','wave','coupe','concrete','chrome','portrait'].map(id=>'/studies/'+id+'.webp')

export function ProfileEditor({details,username,accountName,accountImage,fr,close,save}:{
  details:ProfileDetails; username:string; accountName:string; accountImage?:string|null; fr:boolean
  close:()=>void; save:(name:string,details:ProfileDetails)=>Promise<void>
}) {
  const t=(en:string,french:string)=>fr?french:en
  const dialog=useRef<HTMLDialogElement>(null)
  const file=useRef<HTMLInputElement>(null)
  const initial={...details,username,showName:details.showName??false}
  const [draft,setDraft]=useState(initial)
  const [name,setName]=useState(accountName)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const image=draft.avatar??accountImage
  const dirty=name.trim()!==accountName || JSON.stringify(draft)!==JSON.stringify(initial)
  const title=t('Edit profile','Modifier le profil')
  useEffect(()=>{const el=dialog.current!;el.showModal();return ()=>el.close()},[])
  function update<K extends keyof ProfileDetails>(key:K,value:ProfileDetails[K]){
    setDraft(old=>({...old,[key]:value}))
  }
  async function upload(selected?:File){
    if(!selected)return
    setBusy(true);setError('')
    try{const img=await importImage(selected,selected.name);update('avatar',img.data)}
    catch{setError(t('Choose a readable PNG, JPEG or WebP image.','Choisis une image PNG, JPEG ou WebP lisible.'))}
    finally{setBusy(false)}
  }
  return <dialog ref={dialog} className="profile-editor" aria-label={title} onCancel={e=>{if(busy)e.preventDefault();else close()}}>
    <header><h2>{title}</h2><button type="button" disabled={busy} aria-label={t('Close','Fermer')} onClick={close}><VideoIcon name="close"/></button></header>
    <form onSubmit={async e=>{
      e.preventDefault();if(!dirty||busy)return
      setBusy(true);setError('')
      try{await save(name.trim(),draft);close()}
      catch{setError(t('Could not save your profile. Try again.','Impossible d’enregistrer le profil. Réessaie.'))}
      finally{setBusy(false)}
    }}>
      <div className="pe-body">
        <fieldset><legend>{t('Profile picture','Photo de profil')}</legend>
          <div className="pe-pictures">
            <button type="button" className="pe-picture" disabled={busy} aria-label={t('Upload profile picture','Importer une photo de profil')} onClick={()=>file.current?.click()}>
              {image?<img alt="" src={image}/>:<span>{Array.from(name||username)[0]?.toUpperCase()}</span>}<b><VideoIcon name="plus"/></b>
            </button>
            <input ref={file} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={e=>{void upload(e.target.files?.[0]);e.target.value=''}}/>
            <button type="button" disabled={busy} className="pe-icon" title={t('Random avatar','Avatar aléatoire')} aria-label={t('Random avatar','Avatar aléatoire')} onClick={()=>{
              const choices=portraits.filter(url=>url!==image);update('avatar',choices[Math.floor(Math.random()*choices.length)])
            }}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="7" width="13" height="13" rx="3"/><path d="M8 6V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-1"/><path strokeWidth="2.6" strokeLinecap="round" d="M7 11h0m5 5h0m5-9h0"/></svg></button>
            <button type="button" disabled={!image||busy} className="pe-icon" aria-label={t('Remove picture','Supprimer la photo')} title={t('Remove picture','Supprimer la photo')} onClick={()=>update('avatar','')}><VideoIcon name="trash"/></button>
          </div>
        </fieldset>
        <div className="pe-field"><div className="pe-field-heading"><label htmlFor="pe-name">{t('Name','Nom')}</label>
          <label className="pe-visibility">{t('Show publicly','Afficher publiquement')}<input type="checkbox" role="switch" checked={draft.showName} onChange={e=>update('showName',e.target.checked)}/></label>
        </div><input id="pe-name" required maxLength={48} autoComplete="nickname" value={name} onChange={e=>setName(e.target.value)}/>
          <small>{draft.showName?t('Visible on your profile.','Visible sur ton profil.'):t('Hidden. Visitors see @','Masqué. Les visiteurs voient @')+draft.username}</small>
        </div>
        <label>{t('Username','Nom d’utilisateur')}<input required maxLength={48} pattern="[a-zA-Z0-9_]+" title={t('Letters, numbers and underscores','Lettres, chiffres et tirets bas')} value={draft.username} onChange={e=>update('username',e.target.value)}/></label>
        <div className="pe-field"><label htmlFor="pe-headline">{t('Headline','Titre')}</label><input id="pe-headline" maxLength={120} placeholder={t('Type headline here','Saisis ton titre')} value={draft.headline??''} onChange={e=>update('headline',e.target.value)}/>
          <small>{t('Examples: Film Director, Film Creator','Exemples : réalisatrice, cinéaste')}</small></div>
        <div className="pe-field"><label htmlFor="pe-bio">Bio</label><div className="pe-bio"><textarea id="pe-bio" maxLength={300} placeholder={t('Type bio text here','Écris ta bio')} value={draft.bio} onChange={e=>update('bio',e.target.value)}/><small>{draft.bio.length} / 300</small></div></div>
        <label>{t('Location','Lieu')}<input maxLength={80} placeholder={t('Where are you based?','Où es-tu basé ?')} value={draft.location} onChange={e=>update('location',e.target.value)}/></label>
        <fieldset className="pe-socials"><legend>{t('Socials','Réseaux sociaux')}</legend>
          {socials.map(network=><label key={network.id}><SocialIcon id={network.id}/><span>{network.prefix}</span>
            <input aria-label={network.name} placeholder={network.id==='discord'?t('Discord username','Pseudo Discord'):undefined}
              value={draft[network.id]??''} maxLength={network.limit} pattern={'pattern' in network?network.pattern:'[\\p{L}\\p{M}\\p{N}._\\-·]+'}
              onChange={e=>update(network.id,e.target.value.replace(/^@/,''))}/></label>)}
          <label><VideoIcon name="link"/><input type="url" pattern="https?://.+" aria-label={t('Website','Site web')} placeholder={t('Website URL','Adresse du site web')} value={draft.website} onChange={e=>update('website',e.target.value)}/></label>
        </fieldset>
        <fieldset className="pe-extra"><legend>{t('Additional settings','Réglages supplémentaires')}</legend>
          <label className="pe-visibility">{t('Show total spent on profile','Afficher le total dépensé sur le profil')}
            <input type="checkbox" role="switch" checked={draft.showSpend===true} onChange={e=>update('showSpend',e.target.checked)}/></label>
          <small>{t('Lifetime API usage billed in US dollars.','Total de l’utilisation API facturée en dollars US.')}</small>
        </fieldset>
      </div>
      <footer>{error && <span role="alert">{error}</span>}<button type="button" disabled={busy} onClick={close}>{t('Cancel','Annuler')}</button>
        <button className="pe-save" disabled={busy||!dirty||!name.trim()}>{t('Save','Enregistrer')}</button></footer>
    </form>
  </dialog>
}
