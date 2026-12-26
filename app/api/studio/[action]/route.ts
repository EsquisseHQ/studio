import { museSetup } from '../../../../lib/muse-provider'
import { defaultImageModel, museModel, creationModels } from '../../../../lib/studio-image-models'
import { z } from 'zod'
import { backgrounds, defaults, qualities, studioResolutions, effortLevels } from '../../../../lib/image-settings'
import { elementKinds, fileFormats, formats, maxReferences } from '../../../../lib/types'
import { accountGallery, canAccessRender, generate, imageFor, quoteFor, receiptFor, statusFor, StudioError } from '../../../../lib/server'
import { accountId } from '../../../../lib/auth'
import {walletMode,walletSnapshot} from '../../../../lib/studio-wallet'
import {db} from '../../../../lib/server'

export const runtime = 'nodejs'
type Context = { params: Promise<{ action: string }> }
const error = (message: string, status: number) => Response.json({ error: message }, { status })
const references = z.array(z.object({ id: z.uuid(), name: z.string().trim().min(1).max(100),
  kind: z.enum(['Image', ...elementKinds]), digest: z.string().regex(/^[a-f0-9]{64}$/) })).max(maxReferences)
export async function POST(request: Request, context: Context) {
  const { action } = await context.params
  const origin = request.headers.get('origin')
  const host = request.headers.get('host') || ''
  const localHost = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)
  const sameOrigin = origin === 'https://' + host
  const publicOrigin = process.env.ESQUISSE_PUBLIC_ORIGIN
  const allowed = localHost ? !origin || sameOrigin || origin === 'http://' + host
    : sameOrigin && (origin === publicOrigin || (publicOrigin && host === process.env.RENDER_EXTERNAL_HOSTNAME))
  if (!allowed)
    return error('Unexpected request origin.', 403)
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return error('JSON required.', 415)
  try {
    const data = await request.json()
    const userId = await accountId(request)
    if (action === 'quote') {
      if (data.userId !== undefined && data.userId !== userId) return error('Your session changed. Refresh before generating.',409)
      const model = z.enum(creationModels.map(m=>m.id)).default(defaultImageModel.id).parse(data?.model==='demo'?undefined:data?.model)
      const fileFormat = z.enum(fileFormats).default('png').parse(data?.fileFormat)
      const settings = z.object({quality:z.enum(qualities), resolution:z.enum(studioResolutions), background:z.enum(backgrounds),
        count:z.number().int().min(1).max(4),effort:z.enum(effortLevels).optional()}).default(defaults).parse(data?.settings)
      const setup = model===museModel.id ? (!userId && walletMode()?{unavailable:'Sign in to use your Studio balance.'}:museSetup(userId)) : undefined
      const quote=quoteFor(z.enum(formats).parse(data?.format), model, fileFormat, references.optional().parse(data?.references), settings, userId)
      return Response.json({ ...(setup ? {missingKey:true,...setup} : {}), ...quote,
        ...(quote.wallet&&userId?{availableMicros:walletSnapshot(db(),userId,quote.wallet).available}:{}),
        ...(publicOrigin ? { publicDemo: true } : {}) })
    }
    if (action !== 'generate' && action !== 'status') return error('Unknown action.', 404)
    const id = z.uuid().parse(data?.quoteId)
    if (!canAccessRender(id,userId)) return error('Render not found.',404)
    if (action === 'status') return Response.json(await statusFor(id))
    const input = z.object({ quoteId: z.uuid(), prompt: z.string().trim().min(1).max(2000) }).parse(data)
    const images = z.array(z.string().min(4).max(2_000_000)).max(maxReferences).default([]).parse(data?.images)
    return Response.json(await generate(input.quoteId, input.prompt, images))
  } catch (err) {
    if (err instanceof StudioError) return error(err.message, err.status)
    if (err instanceof z.ZodError || err instanceof SyntaxError) return error('Check the format and prompt.', 400)
    return error('Generation interrupted. Check its status before trying again.', 500)
  }
}
export async function GET(request: Request, context: Context) {
  const { action } = await context.params
  const query = new URL(request.url).searchParams
  const userId = await accountId(request)
  if (action === 'gallery') return userId ? Response.json(accountGallery(userId), {headers:{'Cache-Control':'private, no-store'}}) : error('Sign in to view your gallery.',401)
  const id = query.get('id')
  if (!id || !z.uuid().safeParse(id).success) return error('Invalid ID.', 400)
  if (!canAccessRender(id,userId)) return error('Render not found.',404)
  const headers = new Headers({ 'Cache-Control': 'no-store' })
  if (action === 'image') {
    const image = imageFor(id)
    if (!image) return error('Image not found.', 404)
    const fileFormat = receiptFor(id)?.quote.fileFormat ?? 'png'
    headers.set('Content-Type', 'image/' + fileFormat)
    if (query.has('download')) headers.set('Content-Disposition', `attachment; filename="esquisse-${id}.${fileFormat}"`)
    return new Response(new Uint8Array(image), { headers })
  }
  if (action !== 'receipt') return error('Unknown action.', 404)
  const receipt = receiptFor(id)
  if (!receipt) return error('Attempt not found.', 404)
  if (query.has('download')) headers.set('Content-Disposition', `attachment; filename="receipt-${id}.json"`)
  return Response.json(receipt, { headers })
}
