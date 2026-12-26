'use client'
import {useState} from 'react'
import {authClient} from '../../lib/auth-client'
import {useCopy} from '../i18n'

export default function ResetPassword(){
  const t=useCopy()
  const [status,setStatus]=useState('')
  return <main className="auth-inner" style={{maxWidth:420,margin:'12vh auto'}}>
    <h1>{t('Reset password','Réinitialiser le mot de passe')}</h1>
    {status==='done'?<a href="/image">{t('Password updated. Sign in again.','Mot de passe modifié. Reconnecte-toi.')} →</a>:
      <form onSubmit={async e=>{
        e.preventDefault()
        const token=new URLSearchParams(location.search).get('token')
        if(!token){setStatus('error');return}
        const newPassword=String(new FormData(e.currentTarget).get('password'))
        setStatus('busy')
        try{
          const result=await authClient.resetPassword({token,newPassword})
          if(result.error){setStatus('error');return}
          history.replaceState(null,'','/reset-password')
          setStatus('done')
        }catch{setStatus('error')}
      }}>
        <label>{t('New password','Nouveau mot de passe')}<input name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} required/></label>
        <button className="auth-submit" disabled={status==='busy'}>{t('Save','Enregistrer')}</button>
        {status==='error'&&<p role="alert">{t('Request a new link.','Demande un nouveau lien.')}</p>}
      </form>}
  </main>
}
