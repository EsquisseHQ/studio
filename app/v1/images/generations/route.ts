import { studioImageModels, defaultImageModel } from '../../../../lib/studio-image-models'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { POST as studioPost } from '../../../api/studio/[action]/route'
import { keyOwner, digest } from '../../../../lib/api-store'
import { apiError, json, readJson } from '../../../../lib/api-http'
import { quoteFor, generate, db, StudioError } from '../../../../lib/server'
import { defaults, resolutions } from '../../../../lib/image-settings'
import { fileFormats, formats, maxReferences } from '../../../../lib/types'

export const runtime = 'nodejs'
const schema = z.object({
  model:z.enum(['esquisse-demo', ...studioImageModels.map(m=>m.id)] as const), prompt:z.string().trim().min(1).max(2000),
  aspect_ratio:z.enum(formats).default('1:1'), resolution:z.enum(resolutions).default('1K'),
  output_format:z.enum(fileFormats).default('png'),
  references:z.array(z.object({name:z.string().trim().min(1).max(100),
    data:z.string().min(4).max(2_000_000).regex(/^[A-Za-z0-9+/]+={0,2}$/)})).max(maxReferences).default([])
}).strict()

function requestId(owner: string, nonce: string, input: z.infer<typeof schema>) {
  const connection = db()
  const fingerprint = digest(JSON.stringify(input))
  connection.exec('BEGIN IMMEDIATE')
  try {
    const previous = connection.prepare('SELECT quote_id,fingerprint FROM api_requests WHERE owner=? AND nonce=?').get(owner,nonce)
    if (previous && previous.fingerprint !== fingerprint) throw new StudioError(409,'Idempotency-Key already used with different parameters.')
    let id = previous && String(previous.quote_id)
    if (!id) {
      const today = new Date().setUTCHours(0,0,0,0)
      const usage = connection.prepare('SELECT COUNT(*) AS n FROM api_requests WHERE owner=? AND created_at>=?').get(owner,today)
      if (Number(usage?.n) >= 100) throw new StudioError(429,'Daily pilot quota reached (100 requests per UTC day).')
      const refs = input.references.map(ref => ({id:randomUUID(), name:ref.name, kind:'Image' as const, digest:digest(Buffer.from(ref.data,'base64'))}))
      const model = input.model === 'esquisse-demo' ? defaultImageModel.id : input.model
      const quote = quoteFor(input.aspect_ratio,model,input.output_format,refs,{...defaults,resolution:input.resolution},owner,true)
      connection.prepare('INSERT INTO api_requests VALUES (?,?,?,?,?,?)').run(owner,nonce,fingerprint,quote.id,quote.totalCents,Date.now())
      id = quote.id
    }
    connection.exec('COMMIT')
    return id
  } catch (e) { connection.exec('ROLLBACK'); throw e }
}

export async function POST(request: Request) {
  // The web client presents an accepted studio quote and keeps its normal session and origin checks.
  if (!request.headers.has('authorization') && request.headers.get('x-esquisse-client') === 'studio')
    return studioPost(request,{params:Promise.resolve({action:'generate'})})
  try {
    const owner = keyOwner(db(),request)
    if (!owner) throw new StudioError(401,'A valid Esquisse Bearer key is required.')
    const nonce = request.headers.get('idempotency-key')
    if (!nonce || !/^[\w.:-]{1,128}$/.test(nonce)) throw new StudioError(400,'Supply an Idempotency-Key (1–128 letters, digits, dots, underscores, colons or hyphens).')
    const input = schema.parse(await readJson(request,8_100_000))
    const id = requestId(owner,nonce,input)
    const outcome = await generate(id,input.prompt,input.references.map(r => r.data),true)
    if ('state' in outcome) return json(outcome,outcome.state === 'pending' ? 202 : 502)
    return json({id,model:input.model,supplier:outcome.quote.supplier ?? 'Esquisse',
      image_url:'/v1/images/generations/' + id, receipt:outcome})
  } catch (e) { return apiError(e) }
}
