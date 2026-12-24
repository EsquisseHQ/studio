import { z } from 'zod'
import { requireAccount } from '../../../../lib/account-request'
import { authOrigin } from '../../../../lib/auth'
import { activeKey, apiBalance } from '../../../../lib/api-store'
import { apiError, json, readJson } from '../../../../lib/api-http'
import { checkBalance, credentialStore, provider } from '../../../../lib/provider-accounts'
import { db, StudioError } from '../../../../lib/server'
import { studioOffers } from '../../../../lib/regie-offers'

export const runtime = 'nodejs'
const action = z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('connect'),provider,secret:z.string().trim().min(8).max(2048).regex(/^[!-~]+$/)}),
  z.strictObject({action:z.enum(['refresh','disconnect']),provider}),
  z.strictObject({action:z.literal('route'),scope:z.union([z.literal('default'),z.uuid()]),
    provider:provider.or(z.enum(['esquisse','inherit']))})
])

function account(owner:string) {
  const store = db()
  const connections = store.prepare('SELECT provider,balance,allowance,checked,stale FROM api_providers WHERE owner=?').all(owner)
  const keys = store.prepare('SELECT id,label,prefix FROM api_keys WHERE owner=? AND '+activeKey+' ORDER BY created_at DESC').all(owner)
  const routes = store.prepare('SELECT scope,provider FROM api_route_preferences WHERE owner=?').all(owner)
  return json({connections,keys,routes,credit:apiBalance(store,owner)})
}

export async function GET(request:Request) {
  try {
    const owner=await requireAccount(request)
    const view=new URL(request.url).searchParams.get('view')
    if(view==='regie'||view==='models'||view==='image'||view==='video'||view==='audio')
      return json({options:await studioOffers(db(),owner,view==='regie'?'models':view)})
    return account(owner)
  }
  catch (error) { return apiError(error) }
}

export async function POST(request:Request) {
  try {
    const owner = await requireAccount(request)
    const input = action.parse(await readJson(request,4096))
    const id = input.provider
    const store = db()
    if (input.action==='route') {
      const scope = input.scope
      if (scope!=='default' && !store.prepare('SELECT id FROM api_keys WHERE owner=? AND id=? AND '+activeKey).get(owner,scope))
        throw new StudioError(404,'Active API key not found.')
      if (id==='inherit') {
        store.prepare('DELETE FROM api_route_preferences WHERE owner=? AND scope=?').run(owner,scope)
      } else {
        const saved = store.prepare(`INSERT INTO api_route_preferences(owner,scope,provider)
          SELECT ?,?,? WHERE ?='esquisse' OR EXISTS (SELECT 1 FROM api_providers WHERE owner=? AND provider=? AND stale=0)
          ON CONFLICT(owner,scope) DO UPDATE SET provider=excluded.provider`).run(owner,scope,id,id,owner,id)
        if (!saved.changes) throw new StudioError(409,'Verify the provider connection first.')
      }
    } else if (input.action==='disconnect') {
      store.prepare('DELETE FROM api_providers WHERE owner=? AND provider=?').run(owner,id)
    } else {
      const vault = credentialStore(authOrigin(request),owner,input.provider)
      if (input.action==='connect') {
        const {balance,allowance,checked} = await checkBalance(input.provider,input.secret)
        store.prepare(`INSERT INTO api_providers(owner,provider,sealed,balance,allowance,checked) VALUES (?,?,?,?,?,?)
          ON CONFLICT(owner,provider) DO UPDATE SET sealed=excluded.sealed,balance=excluded.balance,
          allowance=excluded.allowance,checked=excluded.checked,stale=0`)
          .run(owner,id,vault.seal(input.secret),balance,allowance,checked)
      } else {
        const row = store.prepare('SELECT sealed FROM api_providers WHERE owner=? AND provider=?').get(owner,id)
        if (!row) throw new StudioError(404,'Provider not connected.')
        // A refresh in flight must never restore a disconnected or replaced key.
        try {
          const {balance,allowance,checked} = await checkBalance(input.provider,vault.open(String(row.sealed)))
          store.prepare('UPDATE api_providers SET balance=?,allowance=?,checked=?,stale=0 WHERE owner=? AND provider=? AND sealed=?')
            .run(balance,allowance,checked,owner,id,row.sealed)
        } catch (error) {
          store.prepare('UPDATE api_providers SET stale=1 WHERE owner=? AND provider=? AND sealed=?').run(owner,id,row.sealed)
          throw error
        }
      }
    }
    return account(owner)
  } catch (error) {
    if (error instanceof StudioError || error instanceof z.ZodError || error instanceof SyntaxError) return apiError(error)
    return json({error:'Provider storage unavailable. Check your configuration.'},503)
  }
}
