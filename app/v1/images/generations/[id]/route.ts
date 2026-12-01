import { keyOwner } from '../../../../../lib/api-store'
import { json } from '../../../../../lib/api-http'
import { db, imageFor, receiptFor } from '../../../../../lib/server'

export const runtime = 'nodejs'
export async function GET(request: Request, context: {params:Promise<{id:string}>}) {
  const owner = keyOwner(db(), request)
  if (!owner) return json({error:'A valid Esquisse Bearer key is required.'},401)
  const {id} = await context.params
  if (!db().prepare('SELECT 1 FROM api_requests WHERE quote_id=? AND owner=?').get(id,owner))
    return json({error:'Image not found.'},404)
  const receipt = receiptFor(id)
  const bytes = receipt && imageFor(id)
  if (!bytes) return json({error:'Image unavailable.'},404)
  return new Response(new Uint8Array(bytes), {headers:{'Content-Type':'image/' + (receipt?.quote.fileFormat ?? 'png'),
    'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff'}})
}
