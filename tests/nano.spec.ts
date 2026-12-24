import { expect, test } from '@playwright/test'
import { createHash, randomUUID } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { accountGallery, canAccessRender, generate, imageFor, quoteFor, statusFor } from '../lib/server'
import { defaults } from '../lib/image-settings'
import { nanoRoutes } from '../lib/nano-routes'
import { nanoUnavailable } from '../lib/nano-provider'

test('the local pilot edits through the quoted supplier and saves a private, replayable result', async () => {
  const env = {...process.env}
  const fetch = global.fetch
  const dir = mkdtempSync(path.join(tmpdir(), 'esquisse-nano-'))
  const owner = randomUUID()
  Object.assign(process.env, {ESQUISSE_DATA_DIR: dir, ESQUISSE_NANO_PILOT_USER_ID: owner,
    GOOGLE_CLOUD_EXPRESS_API_KEY: 'google-test', RENDERGRID_API_KEY: 'grid-test', GETVIBE_API_KEY: 'white-test', ESQUISSE_PUBLIC_ORIGIN: ''})
  try {
    const image = await sharp({create:{width:32,height:32,channels:3,background:'#336699'}}).png().toBuffer()
    const b64 = image.toString('base64')
    const ref = {id:randomUUID(),kind:'Image' as const,name:'Bottle',digest:createHash('sha256').update(image).digest('hex')}
    for (const route of ['nano-google', 'nano-rendergrid'] as const) {
      const google = route === 'nano-google'
      const quote = quoteFor('4:5', route, 'webp', [ref], {...defaults, resolution:'4K'}, owner)
      expect(quote).toMatchObject({modelId:route, supplier:nanoRoutes[route].supplier, totalCents: google ? 32.4 : 9.45, studioCents:google ? 8.4 : 2.45})
      let calls = 0
      global.fetch = async (input, init) => {
        calls++
        expect(String(input)).toBe((google ? 'https://aiplatform.googleapis.com/v1/publishers/google/models/' :
          'https://api.rendergrid.io/v1beta/models/') + 'gemini-3-pro-image:generateContent')
        expect(new Headers(init?.headers).get('x-goog-api-key')).toBe(google ? 'google-test' : 'grid-test')
        const body = JSON.parse(String(init?.body))
        expect(body.contents[0].parts).toContainEqual({inlineData:{mimeType:'image/png',data:b64}})
        expect(body.generationConfig.imageConfig).toEqual({aspectRatio:'4:5',imageSize:'4K'})
        return Response.json({responseId:'supplier-job',candidates:[{content:{parts:[{inlineData:{mimeType:'image/png',data:b64}}]}}]})
      }
      await expect(generate(quote.id, 'Edit label', [])).rejects.toThrow('references changed')
      const result = await generate(quote.id, 'Edit label', [b64])
      expect(result).toMatchObject({providerRequestId:'supplier-job', quote, simulated:false})
      expect(await statusFor(quote.id)).toEqual(result)
      expect(await generate(quote.id, 'Edit label', [b64])).toEqual(result)
      expect((await sharp(imageFor(quote.id)).metadata()).format).toBe('webp')
      expect(canAccessRender(quote.id, null)).toBe(false)
      const refused = quoteFor('1:1', route)
      await expect(generate(refused.id, 'Text only')).rejects.toThrow('pilot account')
      expect(calls).toBe(1)
    }
    for (const editing of [false, true]) {
      const quote = quoteFor('3:4', 'nano-getvibe', 'png', editing ? [ref] : [], defaults, owner)
      expect(quote.providerCents).toBe(3.75)
      const outputs = editing ? [b64] : []
      let submissions = 0
      global.fetch = async (input, init) => {
        const url = new URL(String(input))
        expect(url.origin).toBe('https://getvibeapi.com')
        const auth = new Headers(init?.headers).get('authorization')
        if (url.pathname === '/api/media/generate') {
          expect(auth).toBe('Bearer white-test')
          submissions++
          expect(JSON.parse(String(init?.body))).toEqual({model:'nano-banana-pro:white', prompt:'Product photo', opts:{
            aspect_ratio:'3:4', resolution:'1K', mode:editing ? 'edit' : 'text-to-image',
            ...(editing ? {image_base64:'data:image/png;base64,' + b64} : {})
          }})
          return Response.json({jobId:'white-job'}, {status:202})
        }
        if (url.pathname === '/api/media/jobs/white-job') {
          expect(auth).toBe('Bearer white-test')
          return Response.json({status:'success',resultUrls:['https://getvibeapi.com/media/r/mock']})
        }
        expect(url.pathname).toBe('/media/r/mock')
        expect(auth).toBeNull()
        return new Response(new Uint8Array(image))
      }
      const result = await generate(quote.id, 'Product photo', outputs)
      expect(result).toMatchObject({providerRequestId:'white-job',quote,simulated:false})
      expect(await generate(quote.id,'Product photo',outputs)).toEqual(result)
      expect(submissions).toBe(1)
      expect(canAccessRender(quote.id,null)).toBe(false)
    }
    expect(nanoUnavailable('nano-getvibe',owner,true)).toContain('Studio only')
    expect(() => quoteFor('4:5','nano-getvibe')).toThrow('aspect ratio')
    expect(accountGallery(owner)).toHaveLength(4)
    const quote = quoteFor('1:1', 'nano-rendergrid', 'png', [], defaults, owner)
    let calls = 0
    global.fetch = async () => { calls++; throw new Error('Lost response') }
    expect(await generate(quote.id, 'Text only')).toMatchObject({state:'review'})
    expect(await generate(quote.id, 'Text only')).toMatchObject({state:'review'})
    expect(calls).toBe(1)
    process.env.ESQUISSE_PUBLIC_ORIGIN = 'https://example.test'
    const hosted = quoteFor('1:1', 'nano-google', 'png', [], defaults, owner)
    await expect(generate(hosted.id, 'Text only')).rejects.toThrow('hosted demo')
  } finally {
    global.fetch = fetch
    for (const key of ['ESQUISSE_DATA_DIR','ESQUISSE_NANO_PILOT_USER_ID','GOOGLE_CLOUD_EXPRESS_API_KEY','RENDERGRID_API_KEY','GETVIBE_API_KEY','ESQUISSE_PUBLIC_ORIGIN']) {
      if (env[key] === undefined) delete process.env[key]
      else process.env[key] = env[key]
    }
  }
})

test('pricing links the quoted supplier and keeps the selected configuration', async ({page}) => {
  await page.goto('/pricing')
  const table = page.getByRole('table',{name:'Image price comparison'})
  const rendergrid = table.getByRole('link',{name:'Rendergrid',exact:true})
  await expect(rendergrid).toHaveAttribute('href','https://rendergrid.io/models/nano-banana-pro')
  await expect.poll(()=>rendergrid.locator('img').evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  const seedream = table.getByRole('row').filter({hasText:'Seedream 5.5'})
  await expect(seedream.getByRole('link',{name:'fal',exact:true})).toHaveAttribute('href','https://fal.ai/models/bytedance/seedream/v5.5/text-to-image')
  await page.setViewportSize({width:390,height:820})
  await page.getByRole('button',{name:/^Nano Banana Pro.*1K/}).click()
  await page.getByRole('button',{name:/^Nano Banana Pro.*4K/}).click()
  await page.getByText('Esquisse price details').click()
  const breakdown = page.getByRole('dialog').locator('.pc-fold')
  await expect(breakdown).toContainText('SupplierRendergrid')
  await expect(breakdown).toContainText('Supplier cost$0.07')
  const supplier = breakdown.getByRole('link',{name:'Rendergrid',exact:true})
  await expect(supplier).toHaveAttribute('target','_blank')
  await page.context().route('https://rendergrid.io/**',route=>route.fulfill({body:'Supplier page'}))
  const popup = page.waitForEvent('popup')
  await supplier.click()
  const tab = await popup
  await expect(tab).toHaveURL('https://rendergrid.io/models/nano-banana-pro')
  await tab.close()
  await expect(breakdown).toBeVisible()
})

test('Nano Banana Pro supplier routes open with the correct generation price', async ({page}) => {
  await page.goto('/image?model=nano-getvibe')
  await expect(page.getByRole('button',{name:'Model: Nano Banana Pro',exact:true})).toBeVisible()
  await expect(page.getByRole('button',{name:/Generate.*\$0\.0506/})).toBeDisabled()
  await page.goto('/image?model=nano-rendergrid')
  await expect(page.getByRole('button',{name:'Model: Nano Banana Pro',exact:true})).toBeVisible()
  await expect(page.getByText('Sign in with the configured pilot account to generate.')).toBeVisible()
  await expect(page.getByRole('button',{name:/Generate.*\$0\.054/})).toBeDisabled()
})

test('one Nano Banana Pro entry exposes only supported creation settings', async ({page}) => {
  await page.goto('/image?model=demo')
  await expect(page.getByRole('button',{name:/^Quality:/})).toBeVisible()
  await page.getByRole('button',{name:'Model: Esquisse Demo'}).click()
  const picker = page.getByRole('dialog',{name:'Image models'})
  await expect(picker).not.toContainText(/GetVibe|Rendergrid|Google Cloud|Black Forest|BFL/)
  const nano = picker.getByRole('button',{name:/Nano Banana Pro/})
  await expect(nano).toHaveCount(1)
  await nano.click()
  await expect(page.getByRole('button',{name:'Resolution: 1K'})).toBeVisible()
  await expect(page.getByRole('button',{name:/^(Quality|Background):/})).toHaveCount(0)
  await expect(page.getByRole('group',{name:'Number of images'})).toHaveCount(0)
  for (const [route, choices] of [['nano-getvibe',5],['nano-rendergrid',11]] as const) {
    await page.goto('/image?model=' + route)
    await expect(page.getByRole('button',{name:'Model: Nano Banana Pro',exact:true})).toBeVisible()
    await page.getByRole('button',{name:'Aspect ratio: 1:1'}).click()
    await expect(page.getByRole('menuitemradio')).toHaveCount(choices)
  }
})
