import { readHermesCatalog, type HermesPlugin } from '../../../../lib/hermes-plugins'

const catalogUrl = 'https://hermes-agent.nousresearch.com/docs/api/plugin-catalog.json'
let cached:HermesPlugin[] = []
let refreshAfter = 0
let pending:Promise<void> | undefined
let stale = false

async function refresh() {
  try {
    const response = await fetch(catalogUrl,{cache:'no-store',signal:AbortSignal.timeout(12000)})
    if(!response.ok) throw new Error('Unavailable catalog')
    const entries = readHermesCatalog(await response.json())
    if(!entries.length) throw new Error('Empty catalog')
    cached = entries
    stale = false
    refreshAfter = Date.now()+3600000
  } catch {
    stale = true
    refreshAfter = Date.now()+60000
  }
}

export async function GET() {
  if(Date.now()>=refreshAfter) {
    pending ??= refresh().finally(()=>{pending=undefined})
    await pending
  }
  return Response.json({entries:cached,stale},{
    status:cached.length ? 200 : 503,
    headers:{'Cache-Control':stale ? 'no-store' : 'public, max-age=300'}
  })
}
