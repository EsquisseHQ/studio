// Loaded only into Playwright's Next.js server. All BFL calls stay in process.
const { randomUUID } = require('node:crypto')
const { appendFileSync } = require('node:fs')
const path = require('node:path')
const originalFetch = global.fetch
const requests = new Map()
global.fetch = async function mockProvider(input, init) {
  const url = new URL(input.url || input)
  if (['api.wavespeed.ai','api.fal.ai','openrouter.ai'].includes(url.hostname) &&
      ['/api/v3/balance','/v1/account/billing','/api/v1/key','/api/v1/credits'].includes(url.pathname)) {
    const auth = new Headers(init?.headers || input.headers).get('authorization')
    if (url.pathname==='/api/v3/balance' && auth==='Bearer wavespeed-fixture')
      return Response.json({code:200,data:{balance:12.34}})
    if (url.pathname==='/v1/account/billing' && url.search==='?expand=credits' && auth==='Key fal:fixture')
      return Response.json({credits:{current_balance:0,currency:'USD'}})
    if (url.pathname==='/api/v1/credits' && auth==='Bearer sk-or-full-fixture')
      return Response.json({data:{total_credits:100,total_usage:24.25}})
    if (url.pathname==='/api/v1/key' && auth==='Bearer sk-or-limited-fixture')
      return Response.json({data:{limit_remaining:4}})
    return Response.json({error:'Invalid test key '+auth},{status:403})
  }
  if (url.hostname === 'api.rendergrid.io') {
    const headers = new Headers(init?.headers || input.headers)
    if (headers.get('x-goog-api-key') !== 'test-grid') return Response.json({}, {status:401})
    const body = JSON.parse(init?.body || await input.text())
    const parts = body.contents[0].parts
    if (parts.at(-1).text === 'Reject image') return Response.json({}, {status:400})
    const bytes = await require('sharp')(path.resolve('public/atelier.webp')).resize(32,32).png().toBuffer()
    return Response.json({responseId:randomUUID(), candidates:[{content:{parts:[
      {inlineData:{mimeType:'image/png', data:bytes.toString('base64')}}
    ]}}]})
  }
  if (!url.hostname.endsWith('.bfl.ai')) return originalFetch(input, init)
  const headers = new Headers(init?.headers || input.headers)
  if (url.hostname === 'delivery.test.bfl.ai') {
    if (headers.has('x-key')) throw new Error('Key sent to image delivery host')
    const {width, height} = requests.get(url.searchParams.get('id'))
    const bytes = await require('sharp')(path.resolve('public/atelier.webp')).resize(width, height).png().toBuffer()
    return new Response(bytes)
  }
  if (headers.get('x-key') !== 'test-only') return Response.json({}, { status: 401 })
  if (url.pathname === '/v1/flux-pro-1.1') {
    const body = JSON.parse(init?.body || await input.text())
    appendFileSync(process.env.ESQUISSE_TEST_CALLS, JSON.stringify(body) + '\n')
    if (body.prompt === 'Lost acknowledgement') throw new Error('Disconnected after submission')
    if (body.prompt === 'Empty account') return Response.json({}, { status: 402 })
    const id = randomUUID()
    requests.set(id, {width: body.width, height: body.height, polls: 0})
    return Response.json({ id, polling_url: 'https://api.test.bfl.ai/v1/get_result?id=' + id })
  }
  const id = url.searchParams.get('id')
  const job = requests.get(id)
  if (!job) return Response.json({ status: 'Task not found' })
  if (job.polls++ === 0) throw new Error('Polling connection interrupted')
  return Response.json({ status: 'Ready', result: { sample: 'https://delivery.test.bfl.ai/result?id=' + id } })
}
