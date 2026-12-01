import { falDimensions, falEndpoint, falModels, type FalModelId } from './fal-models'
import { encodeResult, nanoTimeout } from './nano-provider'
import type { Quote } from './types'

export function falUnavailable(userId: string | null) {
  if (process.env.ESQUISSE_PUBLIC_ORIGIN) return 'Live generation is disabled on the hosted demo.'
  if (!userId || userId !== process.env.ESQUISSE_NANO_PILOT_USER_ID) return 'Sign in with the configured pilot account to generate.'
  if (!process.env.FAL_KEY) return 'This model connection is unavailable.'
}

export async function submitFal(id: FalModelId, quote: Quote, prompt: string, refs: {mimeType:string; data:string}[]) {
  const {quality, background, resolution, count} = quote.settings!
  const family = falModels[id].family
  const input: Record<string,unknown> = {prompt, num_images:count, output_format:'png', sync_mode:true}
  if (refs.length) input.image_urls = refs.map(ref => 'data:' + ref.mimeType + ';base64,' + ref.data)
  if (family === 'banana') {
    input.aspect_ratio = quote.format.toLowerCase()
    if (id === 'nano-banana-2' || id === 'nano-banana-2.1') input.resolution = resolution
  } else {
    input.image_size = falDimensions(quote.format, resolution)
    input.background = background.toLowerCase()
    if (family === 'gpt') input.quality = quality === 'Very high' ? 'xhigh' : quality.toLowerCase()
    if (quote.settings?.effort) input.reasoning_effort = quote.settings.effort.toLowerCase()
  }
  const signal = AbortSignal.timeout(nanoTimeout)
  const response = await fetch('https://fal.run/' + falEndpoint(id, refs.length > 0), {
    method:'POST', redirect:'error', signal, headers:{Authorization:'Key ' + process.env.FAL_KEY,'Content-Type':'application/json'},
    body:JSON.stringify(input)
  })
  if ([400,401,402,403,404,413,422,429].includes(response.status))
    return {ok:false, error:'Image request rejected (HTTP ' + response.status + ').'} as const
  if (!response.ok) throw new Error('Unconfirmed generation')
  const result = await response.json()
  if (!Array.isArray(result.images) || result.images.length !== count) throw new Error('Unexpected image count')
  const images = []
  for (const image of result.images) {
    const bytes = await readFalImage(image?.url, signal)
    images.push(await encodeResult(bytes,quote,response.headers.get('x-fal-request-id') ?? undefined))
  }
  return {...images[0], variations:images.slice(1)}
}

async function readFalImage(url: unknown, signal: AbortSignal) {
  if (typeof url !== 'string') throw new Error('Missing output image')
  let bytes: Buffer
  if (url.startsWith('data:image/')) {
    const comma = url.indexOf(',')
    if (!/^data:image\/(png|jpeg|webp);base64$/.test(url.slice(0,comma))) throw new Error('Unexpected image encoding')
    bytes = Buffer.from(url.slice(comma+1),'base64')
  } else {
    const asset = new URL(url)
    const trusted = asset.hostname === 'fal.media' || asset.hostname.endsWith('.fal.media') ||
      (asset.hostname === 'storage.googleapis.com' && asset.pathname.startsWith('/falserverless/'))
    if (!trusted || asset.protocol !== 'https:' || asset.port || asset.username || asset.password) throw new Error('Unexpected output URL')
    const download = await fetch(asset,{signal, redirect:'error'})
    if (!download.ok) throw new Error('Image download failed')
    bytes = Buffer.from(await download.arrayBuffer())
  }
  return bytes
}
