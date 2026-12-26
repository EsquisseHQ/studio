import { useCopy } from '../../i18n'
import { useEffect, useState } from 'react'
import { authClient } from '../../../lib/auth-client'
import { AccountIcon } from '../../account-icon'
import { Flag } from '../../language-picker'
import { ChoiceMenu } from './choice-menu'
import { languageCodes, languages, saveLanguage, translator, useLanguage } from '../../language'

type User={id:string;name:string;email:string;image?:string|null}
export function Personal({user,fr,children}:{user:User;fr:boolean;children:React.ReactNode}) {
  const language=useLanguage()
  const label=translator(language)('Application language')
  const t=useCopy()
  const prefix='esquisse.account.'+user.id+'.'
  const [editing,setEditing]=useState<null|'name'|'email'|'password'>(null)
  const [value,setValue]=useState('')
  const [password,setPassword]=useState('')
  const [workEmail,setWorkEmail]=useState('')
  const [publish,setPublish]=useState(false)
  const [avatar,setAvatar]=useState('')
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  const [credential,setCredential]=useState<boolean|null>(null)
  useEffect(()=>{
    try {
      setWorkEmail(localStorage.getItem(prefix+'work-email')??'')
      setPublish(localStorage.getItem(prefix+'auto-publish')==='true')
      setAvatar(JSON.parse(localStorage.getItem('esquisse.portfolio.'+user.id)??'{}').details?.avatar??'')
    } catch {setMessage(t('Could not read local preferences.','Lecture des préférences impossible.'))}
    let active=true
    authClient.listAccounts().then(r=>{if(active&&r.data)setCredential(r.data.some(a=>a.providerId==='credential'))}).catch(()=>{})
    return ()=>{active=false}
  },[prefix,user.id])
  function edit(field:typeof editing,text='') {
    setEditing(field);setValue(text);setPassword('');setMessage('')
  }
  async function submit(e:React.FormEvent) {
    e.preventDefault();setBusy(true);setMessage('')
    try {
      if(editing==='name'){
        if(!value.trim()||(await authClient.updateUser({name:value.trim()})).error)throw Error()
      } else if(editing==='password'){
        if((await authClient.changePassword({currentPassword:password,newPassword:value})).error)throw Error()
      } else if(editing==='email'){
        localStorage.setItem(prefix+'work-email',value.trim());setWorkEmail(value.trim())
      }
      edit(null)
    } catch {setMessage(t('Could not save your changes. Check your details and retry.','Enregistrement impossible. Vérifie ta saisie et réessaie.'))} finally {setBusy(false)}
  }
  function form(field:typeof editing) {
    if(field!==editing)return null
    const secret=field==='password'
    return <form className="ms-form" onSubmit={submit}>{secret && <label>{t('Current password','Mot de passe actuel')}<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>}
      <label>{field==='name'?t('Display name','Nom affiché'):secret?t('New password','Nouveau mot de passe'):t('Business email','E-mail professionnel')}<input autoFocus type={secret?'password':field==='name'?'text':'email'} autoComplete={secret?'new-password':field==='name'?'nickname':'email'} minLength={secret?10:undefined} maxLength={field==='name'?48:undefined} required={field!=='email'} value={value} onChange={e=>setValue(e.target.value)}/></label>
      <div><button type="button" onClick={()=>edit(null)}>{t('Cancel','Annuler')}</button> <button className="ms-primary" disabled={busy}>{field==='name'?t('Save profile','Enregistrer le profil'):t('Save','Enregistrer')}</button></div></form>
  }
  return <>
    <div className="ms-identity"><div className="ms-avatar">{avatar||user.image?<img src={avatar||user.image!} alt=""/>:user.name.slice(0,1).toUpperCase()}</div><div><div className="ms-inline"><h1>{user.name}</h1><button onClick={()=>edit('name',user.name)}>{t('Edit','Modifier')}</button></div><p>{user.email}</p></div></div>{form('name')}
    <div className="ms-card"><div className="ms-row"><AccountIcon name="community"/><div><h2>{workEmail?t('Work email','E-mail professionnel'):t('Add your work email','Ajoute ton e-mail professionnel')}</h2><p>{workEmail||t('Save a business contact in this browser.','Enregistre un contact professionnel dans ce navigateur.')}</p></div><button className="ms-accent" onClick={()=>edit('email',workEmail)}>{workEmail?t('Edit','Modifier'):t('+ Add business email','+ Ajouter une adresse')}</button></div>{form('email')}</div>
    {children}
    <div className="ms-card ms-row"><div><h2>{t('Auto-publish new generations','Publier les nouvelles générations')}</h2><p>{t('Add new image generations to your profile’s Shots in this browser.','Ajoute les nouvelles images aux Shots de ton profil dans ce navigateur.')}</p></div><input className="ms-switch" type="checkbox" role="switch" aria-label={t('Auto-publish new generations','Publier les nouvelles générations')} checked={publish} onChange={e=>{try{localStorage.setItem(prefix+'auto-publish',String(e.target.checked));setPublish(e.target.checked)}catch{setMessage(t('Could not save preference.','Enregistrement impossible.'))}}}/></div>
    <div className="ms-card ms-row ms-language" lang={language}>
      <div><h2>{label}</h2><p>{translator(language)('Saved in this browser')}</p></div>
      <ChoiceMenu label={label} value={language}
        options={languageCodes.map(code=>({value:code,label:languages[code],lang:code,icon:<Flag code={code}/>}))}
        change={code=>{
          if(!saveLanguage(code))setMessage(translator(language)('Could not save your settings.'))
        }}/>
    </div>
    <div className="ms-card"><div className="ms-row"><div><h2>{t('Password','Mot de passe')}</h2><p>{credential===false?t('Managed by your sign-in provider.','Géré par ton fournisseur de connexion.'):t('Manage your email sign-in password.','Gère le mot de passe de ton compte.')}</p></div>{credential!==false && <button disabled={credential===null} onClick={()=>edit('password')}>{t('Change','Modifier')}</button>}</div>{form('password')}</div>
    <AccountDeletion fr={fr} owner={user.id}/>
    {message && <p role="alert">{message}</p>}
  </>
}

const deletionItems = [
  ['image', 'Access to all your generations', 'L’accès à toutes tes créations'],
  ['folder', 'All Library & Community content', 'Tes contenus dans la bibliothèque et la communauté'],
  ['tag', 'Current balance and billing', 'Ton solde et ta facturation'],
  ['appearance', 'All saved settings and presets', 'Tous tes réglages et préréglages enregistrés'],
  ['currency', 'Remaining credits on your balance', 'Les crédits restants sur ton compte'],
] as const

function AccountDeletion({fr,owner}: {fr: boolean;owner:string}) {
  const t = useCopy()
  const [checked, setChecked] = useState<string[]>([])
  const [previewed, setPreviewed] = useState(false)
  const [enabled,setEnabled]=useState(false)
  const [password,setPassword]=useState('')
  const [busy,setBusy]=useState(false)
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    fetch('/api/auth/providers').then(r=>r.json()).then(data=>setEnabled(data.deletion===true)).catch(()=>{})
  },[])
  const ready = checked.length === deletionItems.length

  return <details className="ms-card ms-deletion" onToggle={event => {
    if (!event.currentTarget.open) {
      setPassword('')
      setFailed(false)
      setChecked([])
      setPreviewed(false)
    }
  }}>
    <summary>
      <span>{t('Manage Account Deletion', 'Suppression du compte')}
        <small>{t('Account deletion settings', 'Paramètres de suppression du compte')}</small>
      </span>
      <AccountIcon name="chevron"/>
    </summary>
    <div className="ms-deletion-panel">
      <strong id="deletion-warning">
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
          <path d="M10.3 3.8a2 2 0 0 1 3.4 0l9 15.2A2 2 0 0 1 21 22H3a2 2 0 0 1-1.7-3Z"/>
          <path d="M12 9v5m0 3.5v.1" stroke="#24151a" strokeWidth="2" strokeLinecap="round"/>
        </svg>
        {t('Deleting your account will permanently remove the following', 'En supprimant ton compte, tu perdras définitivement les éléments suivants')}
      </strong>
      <div className="ms-deletion-list" role="group" aria-labelledby="deletion-warning">
        {deletionItems.map(([icon, en, french]) => <label key={icon}>
          <AccountIcon name={icon}/>
          {t(en, french)}
          <input type="checkbox" checked={checked.includes(icon)} onChange={event => {
            const selected = event.currentTarget.checked
            setPreviewed(false)
            setChecked(items => selected ? [...items, icon] : items.filter(item => item !== icon))
          }}/>
        </label>)}
      </div>
      {enabled&&ready&&<label>{t('Confirm with your password','Confirme avec ton mot de passe')}
        <input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/>
      </label>}
      <div className="ms-deletion-actions">
        <button type="button" disabled={!ready||busy||(enabled&&!password)} aria-describedby="deletion-status" onClick={async() => {
          if(enabled){
            if(!window.confirm(t('Permanently delete your Studio account and saved images?','Supprimer définitivement ton compte Studio et tes images enregistrées ?')))return
            setBusy(true);setFailed(false)
            try{
              const result=await authClient.deleteUser({password})
              if(result.error)throw Error()
              for(const store of [localStorage,sessionStorage]){
                for(const key of Object.keys(store))if(key.startsWith('esquisse.')&&key.includes(owner))store.removeItem(key)
              }
              location.replace('/image')
            }catch{setFailed(true);setPassword('')}
            finally{setBusy(false)}
            return
          }
          setChecked([])
          setPreviewed(true)
        }}>{t('Delete Account', 'Supprimer le compte')}</button>
        <small id="deletion-status" role="status">{enabled?(failed?t('Check your password or contact support for a manual review.','Vérifie ton mot de passe ou demande une vérification au support.'):
          t('Permanent deletion. Paid or shared accounts require review. Local copies and backups may remain.','Suppression définitive. Les comptes payants ou avec publications nécessitent une vérification. Les copies locales et sauvegardes peuvent subsister.')):previewed
          ? t('Preview complete. Your account and data are unchanged.', 'Simulation terminée. Ton compte et tes données restent intacts.')
          : ready && t('Preview only. This will not delete your account.', 'Simulation uniquement. Ton compte ne sera pas supprimé.')}</small>
      </div>
    </div>
  </details>
}
