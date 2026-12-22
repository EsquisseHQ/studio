import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { StudioError } from './server'

export const provider = z.enum(['wavespeed','fal','openrouter'])
type Provider = z.infer<typeof provider>
const urls = {
  wavespeed:'https://api.wavespeed.ai/api/v3/balance',
  fal:'https://api.fal.ai/v1/account/billing?expand=credits',
  openrouter:'https://openrouter.ai/api/v1/credits'
}

function masterKey(origin:string) {
  const configured = process.env.ESQUISSE_PROVIDER_MASTER_KEY
  if (configured) {
    const key = Buffer.from(configured,'base64')
    if (key.length===32) return key
  } else if (['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname)) {
    // Loopback only. The data directory is initialized by db().
    const file = path.resolve(process.env.ESQUISSE_DATA_DIR || '.esquisse','provider.key')
    try { writeFileSync(file,randomBytes(32),{flag:'wx',mode:0o600}) }
    catch (e) { if ((e as NodeJS.ErrnoException).code!=='EEXIST') throw e }
    const key = readFileSync(file)
    if (key.length===32) return key
  }
  throw new StudioError(503,'Provider key storage is not configured.')
}

export function credentialStore(origin:string,owner:string,id:Provider) {
  const key = masterKey(origin)
  const context = Buffer.from(JSON.stringify([owner,id]))
  return {
    seal(secret:string) {
      const nonce = randomBytes(12)
      const cipher = createCipheriv('aes-256-gcm',key,nonce)
      cipher.setAAD(context)
      const body = Buffer.concat([cipher.update(secret,'utf8'),cipher.final()])
      return Buffer.concat([nonce,cipher.getAuthTag(),body]).toString('base64')
    },
    open(value:string) {
      const bytes = Buffer.from(value,'base64')
      const cipher = createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12))
      cipher.setAAD(context)
      cipher.setAuthTag(bytes.subarray(12,28))
      return Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]).toString('utf8')
    }
  }
}

export async function checkBalance(id:Provider, secret:string) {
  if (secret.startsWith('esq_') || (secret.startsWith('sk-or-') && id!=='openrouter') ||
      (secret.includes(':') && id!=='fal'))
    throw new StudioError(400,'Use a key issued by the selected provider.')
  const headers = {Authorization:(id==='fal' ? 'Key ' : 'Bearer ')+secret}
  const signal = AbortSignal.timeout(9000)
  const read = (url:string)=>fetch(url,{headers,signal,redirect:'error',cache:'no-store'})
  try {
    let response = await read(urls[id])
    // A standard OpenRouter key may only be allowed to inspect its own limit.
    const allowance = id==='openrouter' && [401,403].includes(response.status)
    if (allowance) response = await read('https://openrouter.ai/api/v1/key')
    if ([401,403].includes(response.status)) throw new StudioError(422,
      id==='fal' ? 'Check your fal key and its billing:usage:read permission.' : 'The provider rejected the key. Check its permissions.')
    if (response.status===429) throw new StudioError(429,'Provider rate limit reached. Try again later.')
    if (!response.ok) throw new Error()
    const result = await response.json()
    let balance: number | null
    if (id==='wavespeed') {
      if (result.code!==200) throw new Error()
      balance = z.number().parse(result.data.balance)
    } else if (id==='fal') {
      if (result.credits.currency!=='USD') throw new Error()
      balance = z.number().parse(result.credits.current_balance)
    } else if (allowance) {
      balance = z.number().nullable().parse(result.data.limit_remaining)
    } else {
      const data = z.object({total_credits:z.number(),total_usage:z.number()}).parse(result.data)
      balance = data.total_credits-data.total_usage
    }
    return {balance,allowance:Number(allowance),checked:new Date().toISOString()}
  } catch (error) {
    if (error instanceof StudioError) throw error
    throw new StudioError(502,'Could not verify the provider balance. Try again later.')
  }
}
