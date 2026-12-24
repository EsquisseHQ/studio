import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import type { Quote, Receipt } from '../lib/types'

async function countSubmissions(prompt: string) {
  const log = await readFile(process.env.ESQUISSE_TEST_CALLS!, 'utf8')
  return log.trim().split('\n').filter(line => JSON.parse(line).prompt === prompt).length
}

test('a FLUX attempt survives a reload and a failed poll and downloads one image', async ({ page, request }) => {
  const prompt = 'Golden bottle in hard sunlight'
  await page.goto('/image?model=flux')
  await expect(page.getByRole('button', {name: /^Model: /})).toHaveText(/FLUX/)
  await page.getByRole('button', {name: /^Aspect ratio:/}).click()
  await page.getByRole('menuitemradio', {name: '16:9'}).click()
  await page.getByRole('button', {name:/^File format:/}).click()
  await page.getByRole('menuitemradio', {name:'WEBP'}).click()
  await page.getByLabel('Description', { exact: true }).fill(prompt)
  await expect(page.getByRole('button', {name:/Generate/})).toContainText('$0.054')
  const accepted = page.waitForResponse(res => res.url().endsWith('/v1/images/generations') && res.ok())
  await page.getByRole('button', { name: /Generate/ }).click()
  const { id } = await (await accepted).json()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Download WEBP' })).toBeVisible()
  const receipt: Receipt = await (await request.get('/api/studio/receipt?id=' + id)).json()
  expect(receipt.quote).toMatchObject({ id, format: '16:9', fileFormat: 'webp', currency: 'USD', providerCents: 4, studioCents: 1.4, totalCents: 5.4 })
  expect(receipt).toMatchObject({ prompt, simulated: false, chargedCents: 0, width: 1024, height: 576 })
  expect(receipt.providerRequestId).toBeTruthy()
  expect(receipt.billing).toEqual({ providerPayer: 'BFL account holder', providerQuotedCents: 4, studioCollectedCents: 0 })
  const image = await request.get('/api/studio/image?id=' + id + '&download=1')
  expect(image.headers()['content-type']).toBe('image/webp')
  expect((await image.body()).subarray(8, 12).toString()).toBe('WEBP')
  expect(await countSubmissions(prompt)).toBe(1)
})

test('concurrent accepts and a lost acknowledgement never repeat the paid POST', async ({ request }) => {
  const prompt = 'Lost acknowledgement'
  const quote: Quote = await (await request.post('/api/studio/quote', { data: { format: '1:1', model: 'flux' } })).json()
  const submit = () => request.post('/api/studio/generate', { data: { quoteId: quote.id, prompt } })
  await Promise.all([submit(), submit()])
  expect(await (await submit()).json()).toMatchObject({ id: quote.id, state: 'review' })
  expect((await request.post('/api/studio/generate', { data: { quoteId: quote.id, prompt: 'Another prompt' } })).status()).toBe(409)
  expect(await countSubmissions(prompt)).toBe(1)
})

test('a refused FLUX submission reports the provider response and cannot be replayed as a new job', async ({ request }) => {
  const quote = await (await request.post('/api/studio/quote', { data: { model: 'flux', format: '1:1' } })).json()
  const prompt = 'Empty account'
  const submit = () => request.post('/api/studio/generate', { data: { quoteId: quote.id, prompt } })
  expect(await (await submit()).json()).toMatchObject({ state: 'failed', message: expect.stringContaining('402') })
  expect(await (await submit()).json()).toMatchObject({ state: 'failed' })
  expect(await countSubmissions(prompt)).toBe(1)
})
