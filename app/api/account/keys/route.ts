import { z } from 'zod'
import { accountId } from '../../../../lib/auth'
import { apiBalance, createKey, listKeys } from '../../../../lib/api-store'
import { apiError, json, readJson } from '../../../../lib/api-http'
import { db, StudioError } from '../../../../lib/server'

export const runtime = 'nodejs'
async function owner(request: Request) {
  if (request.method !== 'GET') {
    const host = request.headers.get('host')
    const origin = request.headers.get('origin')
    const loopback = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(host ?? '')
    const expected = process.env.ESQUISSE_PUBLIC_ORIGIN || process.env.BETTER_AUTH_URL
    if (!origin || !(loopback && [`http://${host}`, `https://${host}`].includes(origin) || expected && new URL(expected).origin === origin))
      throw new StudioError(403,'Unexpected request origin.')
  }
  const id = await accountId(request)
  if (!id) throw new StudioError(401,'Sign in to manage your API keys.')
  return id
}
export async function GET(request: Request) {
  try {
    const id = await owner(request)
    return json({keys:listKeys(db(),id), available_usd_cents:apiBalance(db(),id)})
  } catch (e) { return apiError(e) }
}
export async function POST(request: Request) {
  try {
    const id = await owner(request)
    const {name} = z.object({name:z.string().trim().min(1).max(64)}).parse(await readJson(request,1024))
    const key = createKey(db(),id,name)
    return key ? json({key},201) : json({error:'Revoke a key before creating another (10 active keys per account).'},409)
  } catch (e) { return apiError(e) }
}
export async function DELETE(request: Request) {
  try {
    const ownerId = await owner(request)
    const {id} = z.object({id:z.uuid()}).parse(await readJson(request,1024))
    const result = db().prepare('DELETE FROM api_keys WHERE owner=? AND id=?').run(ownerId,id)
    return result.changes ? json({revoked:true}) : json({error:'Key not found.'},404)
  } catch (e) { return apiError(e) }
}
