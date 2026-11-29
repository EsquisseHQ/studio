'use client'

import { useEffect, useRef, useState } from 'react'
import { authClient } from '../lib/auth-client'

export function AuthDialog({close}: {close: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [signup, setSignup] = useState(false)
  const [google, setGoogle] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    dialog.current?.showModal()
    fetch('/api/auth/providers').then(r => r.json()).then(p => setGoogle(p.google === true)).catch(() => {})
  }, [])
  async function submit(action: () => Promise<{error: {message?:string} | null}>, redirect = false) {
    if (busy) return
    setBusy(true); setError('')
    try {
      const result = await action()
      if (result.error) setError(result.error.message || 'Unable to continue. Please try again.')
      else if (!redirect) { close(); window.location.reload() }
    } catch { setError('Could not reach the account service. Please try again.') }
    finally { setBusy(false) }
  }
  return <dialog ref={dialog} className="profile-dialog auth-dialog" aria-labelledby="auth-heading" onClose={close}
    onClick={event => { if (event.target === dialog.current) dialog.current.close() }}>
    <div className="auth-inner">
      <button className="auth-close" type="button" aria-label="Close" onClick={close}>×</button>
      <img src="/esquisse-logo.png" alt="" width="40" height="40" />
      <h2 id="auth-heading">{signup ? 'Create your Esquisse account' : 'Sign in to Esquisse'}</h2>
      <p>Access your saved images from any browser.</p>
      <button type="button" className="auth-google" disabled={!google || busy}
        onClick={() => submit(() => authClient.signIn.social({provider:'google', callbackURL:location.pathname + location.search}), true)}>Continue with Google</button>
      {!google && <small>Google sign-in is unavailable on this installation.</small>}
      <div className="auth-divider">or continue with email</div>
      <form onSubmit={e => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        const email = String(data.get('email')).trim(), password = String(data.get('password'))
        void submit(() => signup ? authClient.signUp.email({email, password, name:String(data.get('name')).trim()}) : authClient.signIn.email({email, password}))
      }}>
        {signup && <label>Display name<input autoComplete="nickname" name="name" required maxLength={48} /></label>}
        <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <label>Password<input key={String(signup)} name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'}
          required minLength={signup ? 10 : 1} maxLength={128} /></label>
        {signup && <small>Use at least 10 characters.</small>}
        {error && <p role="alert">{error}</p>}
        <button className="auth-submit" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}</button>
      </form>
      <button type="button" className="auth-switch" disabled={busy} onClick={() => {setSignup(!signup); setError('')}}>
        {signup ? 'Already have an account? Sign in' : 'Create an account'}</button>
    </div>
  </dialog>
}
