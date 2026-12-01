import { setTimeout as delay } from 'node:timers/promises'
import type { Quote } from './types'

const origin = 'https://getvibeapi.com'
export async function generateGetVibe(quote: Quote, prompt: string, references: {mimeType: string; data: string}[], key: string, signal: AbortSignal) {
  const headers = { Authorization: 'Bearer ' + key }
  const inputs = references.map(ref => 'data:' + ref.mimeType + ';base64,' + ref.data)
  const submission = await fetch(origin + '/api/media/generate', {
    method: 'POST', headers: {...headers, 'Content-Type': 'application/json'}, redirect: 'error', signal,
    body: JSON.stringify({ model: 'nano-banana-pro:white', prompt, opts: {
      resolution: quote.settings!.resolution, aspect_ratio: quote.format,
      mode: inputs.length ? 'edit' : 'text-to-image',
      ...(inputs.length === 1 ? { image_base64: inputs[0] } : inputs.length ? { input_base64: inputs } : {})
    } })
  })
  if ([400,401,402,403,404,413,422,429].includes(submission.status))
    return {ok:false, error: submission.status === 402 ? 'Insufficient GetVibe balance.' : 'GetVibe rejected the request (HTTP ' + submission.status + ').'} as const
  if (!submission.ok) throw new Error('Unconfirmed GetVibe submission')
  const {jobId} = await submission.json()
  if (typeof jobId !== 'string' || !jobId) throw new Error('Missing GetVibe job ID')
  const statusUrl = origin + '/api/media/jobs/' + encodeURIComponent(jobId)
  while (true) {
    const status = await fetch(statusUrl, {headers, redirect:'error', cache:'no-store', signal})
    if (status.ok) {
      const job = await status.json()
      if (job.status === 'fail') return {ok:false, error:'GetVibe could not complete the image.'} as const
      if (job.status === 'success') {
        const url = new URL(job.resultUrls?.[0])
        if (url.origin !== origin || url.username || url.password || !/^\/(media\/r|api\/media\/file)\//.test(url.pathname))
          throw new Error('Unexpected GetVibe result URL')
        const image = await fetch(url, {redirect:'error', signal})
        if (!image.ok) throw new Error('GetVibe image download failed')
        return {ok:true, bytes:Buffer.from(await image.arrayBuffer()), requestId:jobId} as const
      }
    } else if (status.status !== 429 && status.status < 500) throw new Error('GetVibe status unavailable')
    await delay(3000, undefined, {signal})
  }
}
