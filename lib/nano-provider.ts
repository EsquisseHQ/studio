import sharp from 'sharp'
import { generateGetVibe } from './getvibe'
import { nanoModel, nanoRoutes, type NanoRoute } from './nano-routes'
import type { Quote } from './types'

const endpoints = {
  'nano-rendergrid': 'https://api.rendergrid.io/v1beta/models/',
  'nano-google': 'https://aiplatform.googleapis.com/v1/publishers/google/models/'
}
function apiKey(route: NanoRoute) {
  if (route === 'nano-getvibe') return process.env.GETVIBE_API_KEY
  return route === 'nano-rendergrid' ? process.env.RENDERGRID_API_KEY : process.env.GOOGLE_CLOUD_EXPRESS_API_KEY
}
export function nanoUnavailable(route: NanoRoute, userId: string | null, api = false) {
  if (process.env.ESQUISSE_PUBLIC_ORIGIN) return 'Live suppliers are disabled on the hosted demo.'
  if (api && route !== 'nano-rendergrid') return 'This supplier is available in Image Studio only.'
  if (!userId || (!api && userId !== process.env.ESQUISSE_NANO_PILOT_USER_ID)) return 'Sign in with the configured pilot account to generate.'
  if (!apiKey(route)) return nanoRoutes[route].supplier + ' needs a server API key.'
}
export function preferredNanoRoute(): NanoRoute {
  return (Object.keys(nanoRoutes) as NanoRoute[]).find(route => apiKey(route)) ?? 'nano-getvibe'
}
export const nanoTimeout = 620_000
type Part = { thought?: boolean; inlineData?: { data: string; mimeType: string } }
type GeminiResponse = {responseId?: string; candidates?: {content?: {parts?: Part[]}}[]}

export async function submitNano(route: NanoRoute, quote: Quote, prompt: string, refs: {mimeType: string; data: string}[]) {
  if (route === 'nano-getvibe') {
    const result = await generateGetVibe(quote, prompt, refs, apiKey(route)!, AbortSignal.timeout(nanoTimeout))
    if (!result.ok) return result
    return encodeResult(result.bytes, quote, result.requestId)
  }
  const supplier = nanoRoutes[route].supplier
  const parts = refs.flatMap((ref, i) => [
    {text: quote.references![i].kind + ': ' + quote.references![i].name},
    {inlineData: ref}
  ])
  const response = await fetch(endpoints[route] + nanoModel + ':generateContent', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(nanoTimeout),
    headers: {'Content-Type': 'application/json', 'x-goog-api-key': apiKey(route)!},
    body: JSON.stringify({contents: [{role: 'user', parts: [...parts, {text: prompt}]}],
      generationConfig: {responseModalities: ['IMAGE'], imageConfig: {
        imageSize: quote.settings!.resolution, ...(quote.format === 'Auto' ? {} : {aspectRatio: quote.format})
      }}})
  })
  if (!response.ok) {
    if ([400,401,402,403,404,413,429].includes(response.status))
      return {ok: false, error: supplier + ' rejected this request (HTTP ' + response.status + ').'} as const
    throw new Error('Unconfirmed supplier response')
  }
  const body: GeminiResponse = await response.json()
  const image = body.candidates?.[0]?.content?.parts?.find(p => !p.thought && p.inlineData?.mimeType.startsWith('image/'))?.inlineData
  if (!image?.data) return {ok: false, error: supplier + ' returned no image.'} as const
  return encodeResult(Buffer.from(image.data, 'base64'), quote, body.responseId)
}

export async function encodeResult(bytes: Buffer, quote: Quote, requestId?: string) {
  const {data, info} = await sharp(bytes, {limitInputPixels: 32_000_000})
    .toFormat(quote.fileFormat ?? 'png').toBuffer({resolveWithObject: true})
  return {ok: true, data, info, requestId} as const
}
