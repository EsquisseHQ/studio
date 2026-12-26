import { betterAuth } from 'better-auth'
import { getMigrations } from 'better-auth/db/migration'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import {APIError} from 'better-auth/api'

export function mailEnabled(){
  return Boolean(process.env.RESEND_API_KEY && process.env.ESQUISSE_MAIL_FROM)
}

function sendAccountMail(subject:string) {
  return async ({user,url}:{user:{email:string};url:string})=>{
    const response=await fetch('https://api.resend.com/emails',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
      headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({from:process.env.ESQUISSE_MAIL_FROM,to:[user.email],subject,
        text:subject+'\n\n'+url+'\n\nSi tu n’as pas demandé ce lien, ignore ce message.'})
    })
    if(!response.ok)throw new Error('Account email unavailable')
  }
}

export function googleEnabled() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
}

export function authOrigin(request: Request) {
  const configured = process.env.BETTER_AUTH_URL || process.env.ESQUISSE_PUBLIC_ORIGIN
  if (configured) return new URL(configured).origin
  const url = new URL(request.url)
  // Next.js can normalize loopback URLs to localhost. Use the actual loopback
  // host so that cookies and the OAuth callback stay on the original origin.
  const host = request.headers.get('host') || url.host
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)) throw Error('Set BETTER_AUTH_URL.')
  return url.protocol + '//' + host
}

async function initialize(origin: string) {
  const loopback = ['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname)
  let secret = process.env.BETTER_AUTH_SECRET
  if (!loopback && (!secret || !origin.startsWith('https://') || !process.env.ESQUISSE_DATA_DIR))
    throw Error('Hosted accounts require HTTPS, a session secret and persistent storage.')
  const dir = path.resolve(process.env.ESQUISSE_DATA_DIR || '.esquisse')
  mkdirSync(dir, {recursive:true})
  const database = new DatabaseSync(path.join(dir, 'accounts.sqlite'))
  database.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON')
  if (!secret) {
    database.exec('CREATE TABLE IF NOT EXISTS local_config (id INTEGER PRIMARY KEY, value TEXT NOT NULL)')
    database.prepare('INSERT OR IGNORE INTO local_config VALUES (1, ?)').run(randomBytes(48).toString('base64url'))
    secret = String(database.prepare('SELECT value FROM local_config WHERE id=1').get()!.value)
  }
  const config = {
    baseURL:origin, secret, database, emailAndPassword:{enabled:true, minPasswordLength:10,
      requireEmailVerification:mailEnabled(),revokeSessionsOnPasswordReset:true,
      ...(mailEnabled()?{sendResetPassword:sendAccountMail('Esquisse · Réinitialiser ton mot de passe')}: {})},
    ...(mailEnabled()?{emailVerification:{sendOnSignUp:true,sendOnSignIn:true,autoSignInAfterVerification:true,
      sendVerificationEmail:sendAccountMail('Esquisse · Confirmer ton adresse e-mail')}}:{}),
    user:{deleteUser:{enabled:true,beforeDelete:async(user:{id:string})=>{
      const {eraseStudioAccount}=await import('./erase-account')
      if(!eraseStudioAccount(user.id))throw new APIError('BAD_REQUEST',{message:'Account requires manual review before deletion.'})
    }}},
    advanced:{useSecureCookies:origin.startsWith('https://')},
    account:{accountLinking:{enabled:false}},
    socialProviders:googleEnabled() ? {google:{clientId:process.env.GOOGLE_CLIENT_ID!, clientSecret:process.env.GOOGLE_CLIENT_SECRET!}} : {}
  }
  try {
    const migrations = await getMigrations(config)
    await migrations.runMigrations()
    return betterAuth(config)
  } catch (error) { database.close(); throw error }
}

const state = globalThis as typeof globalThis & { esquisseAuth?: Map<string, ReturnType<typeof initialize>> }
export function getAuth(request: Request) {
  const origin = authOrigin(request)
  const instances = state.esquisseAuth ??= new Map()
  let auth = instances.get(origin)
  if (!auth) {
    auth = initialize(origin).catch(error => { instances.delete(origin); throw error })
    instances.set(origin, auth)
  }
  return auth
}

export async function accountId(request: Request) {
  if (!request.headers.get('cookie')?.includes('better-auth.session_token')) return null
  const auth = await getAuth(request)
  return (await auth.api.getSession({headers:request.headers}))?.user.id ?? null
}
