import { z } from 'zod'
import { requireAccount } from '../../../../lib/account-request'
import { apiBalance, createKey, listKeys } from '../../../../lib/api-store'
import { apiError, json, readJson } from '../../../../lib/api-http'
import { db, StudioError } from '../../../../lib/server'

export const runtime = 'nodejs'
export async function GET(request: Request) {
  try {
    const id = await requireAccount(request,'Sign in to manage your API keys.')
    return json({keys:listKeys(db(),id), available_usd_cents:apiBalance(db(),id)})
  } catch (e) { return apiError(e) }
}
export async function POST(request: Request) {
  try {
    const id = await requireAccount(request,'Sign in to manage your API keys.')
    const {name,expires_on,expires_at} = z.object({name:z.string().trim().min(1).max(64),expires_on:z.iso.date().optional(),
      expires_at:z.iso.datetime({precision:3}).optional()}).refine(value=>!(value.expires_on && value.expires_at)).parse(await readJson(request,1024))
    if (expires_on && expires_on < new Date().toISOString().slice(0,10)) throw new StudioError(400,'Choose today or a later expiration date.')
    if (expires_at && Date.parse(expires_at)<=Date.now()) throw new StudioError(400,'Choose a future expiration time.')
    const key = createKey(db(),id,name,expires_on,expires_at)
    return key ? json({key},201) : json({error:'Revoke a key before creating another (10 active keys per account).'},409)
  } catch (e) { return apiError(e) }
}
export async function DELETE(request: Request) {
  try {
    const ownerId = await requireAccount(request,'Sign in to manage your API keys.')
    const {id} = z.object({id:z.uuid()}).parse(await readJson(request,1024))
    const result = db().prepare('DELETE FROM api_keys WHERE owner=? AND id=?').run(ownerId,id)
    return result.changes ? json({revoked:true}) : json({error:'Key not found.'},404)
  } catch (e) { return apiError(e) }
}
