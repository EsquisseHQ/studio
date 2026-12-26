import { z } from 'zod'
import { StudioError } from './server'

export const json = (body: unknown, status = 200) =>
  Response.json(body, {status, headers: {'Cache-Control':'private, no-store'}})

export function apiError(error: unknown) {
  if (error instanceof StudioError) return json({error:error.message}, error.status)
  if (error instanceof z.ZodError || error instanceof SyntaxError) return json({error:'Invalid request parameters.'}, 400)
  return json({error:'Request interrupted. Retry using the same Idempotency-Key.'}, 500)
}

export async function readJson(request: Request, maxBytes: number) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') throw new StudioError(415,'JSON required.')
  return JSON.parse(await readText(request,maxBytes))
}

export async function readText(request: Request, maxBytes: number) {
  if (!request.body) throw new StudioError(400,'Missing JSON body.')
  if (Number(request.headers.get('content-length')) > maxBytes) throw new StudioError(413,'Request too large.')
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    for (;;) {
      const {value, done} = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxBytes) { await reader.cancel(); throw new StudioError(413,'Request too large.') }
      chunks.push(value)
    }
  } finally { reader.releaseLock() }
  return Buffer.concat(chunks).toString('utf8')
}
