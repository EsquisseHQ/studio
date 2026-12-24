import { expect, test } from '@playwright/test'
import { randomUUID, createHash } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { falIds, falModels } from '../lib/fal-models'
import { defaults } from '../lib/image-settings'
import { canAccessRender, generate, imageFor, quoteFor } from '../lib/server'

test('all nine local pilot models generate, edit and replay private batches', async () => {
  const owner = randomUUID()
  const overrides = {ESQUISSE_DATA_DIR:mkdtempSync(path.join(tmpdir(),'esquisse-fal-')),
    ESQUISSE_NANO_PILOT_USER_ID:owner,FAL_KEY:'test-only',ESQUISSE_PUBLIC_ORIGIN:''}
  const env = {...process.env}
  const originalFetch = global.fetch
  Object.assign(process.env,overrides)
  try {
    const image = await sharp({create:{width:24,height:24,channels:3,background:'red'}}).png().toBuffer()
    const b64 = image.toString('base64')
    const ref = {id:randomUUID(),kind:'Image' as const,name:'Sample',digest:createHash('sha256').update(image).digest('hex')}
    for (const id of falIds) for (const edit of [false,true]) {
      const model = falModels[id]
      const quote = quoteFor('1:1',id,'webp',edit ? [ref] : [],{...defaults,resolution:id==='seedream-5.5'?'2K':defaults.resolution,count:2},owner)
      let submissions = 0
      global.fetch = async (url, init) => {
        submissions++
        const endpoint = id === 'nano-banana-2-lite' && edit ? 'google/nano-banana-lite/edit' :
          model.path + (edit ? '/edit' : model.family === 'banana' ? '' : '/text-to-image')
        expect(String(url)).toBe('https://fal.run/' + endpoint)
        const body = JSON.parse(String(init?.body))
        expect(body.num_images).toBe(2)
        expect(body.image_urls).toEqual(edit ? ['data:image/png;base64,' + b64] : undefined)
        expect(body.quality).toBe(model.family === 'gpt' ? 'auto' : undefined)
        expect(body.reasoning_effort).toBe(id.startsWith('gpt-image-2.6') ? 'high' : undefined)
        expect(body.resolution).toBe(['nano-banana-2','nano-banana-2.1'].includes(id) ? '1K' : undefined)
        return Response.json({images:Array(2).fill({url:'data:image/png;base64,' + b64})})
      }
      const result = await generate(quote.id,'Test image',edit ? [b64] : [])
      if ('state' in result) throw Error(result.message)
      expect(result.model).toBe(model.name)
      expect(result.variations).toHaveLength(1)
      expect(canAccessRender(result.variations![0].id,null)).toBe(false)
      expect((await sharp(imageFor(result.id)).metadata()).format).toBe('webp')
      expect(await generate(quote.id,'Test image',edit ? [b64] : [])).toEqual(result)
      expect(submissions).toBe(1)
      if (id === 'seedream-5.5') expect(quote.totalCents).toBeCloseTo(edit ? 17.42 : 14.18)
      if (model.family === 'gpt') expect(quote.totalCents).toBeNull()
    }
    expect(() => quoteFor('1:1','nano-banana-2-lite','png',[],{...defaults,resolution:'4K'})).toThrow('settings')
    expect(() => quoteFor('8:1','gpt-image-2.6-flare')).toThrow('aspect ratio')
  } finally {
    global.fetch = originalFetch
    for (const key of Object.keys(overrides)) {
      if (env[key] === undefined) delete process.env[key]
      else process.env[key] = env[key]
    }
  }
})

test('the model list and settings follow the selected image model', async ({page}) => {
  await page.goto('/image?model=gpt-image-2.6-sunburst')
  const picker = page.getByRole('button',{name:/^Model:/})
  await expect(picker).toHaveAccessibleName('Model: GPT Image 2.6 Sunburst')
  await expect(page.getByRole('button',{name:'Reasoning effort: High'})).toBeVisible()
  await picker.click()
  const panel = page.getByRole('dialog',{name:'Image models'})
  await expect(panel.getByRole('group',{name:'Popular models'}).getByRole('button')).toHaveCount(3)
  await expect(panel.getByRole('group',{name:'All models'}).getByRole('button')).toHaveCount(9)
  for (const [family,creator] of [['GPT Image','openai'],['Nano Banana','google'],['Seedream','bytedance'],['FLUX','flux']]) {
    const logos = panel.getByRole('button',{name:new RegExp('^' + family)}).locator('.creator-glyph')
    for (const logo of await logos.all()) await expect(logo).toHaveCSS('mask-image',new RegExp('/model-creators/' + creator + '\\.svg'))
  }
  for (const id of falIds) await expect(panel.getByText(falModels[id].name,{exact:true})).toHaveCount(1)
  await panel.getByText('Nano Banana 2 Lite',{exact:true}).click()
  await expect(page.getByRole('button',{name:/^(Quality|Resolution|Reasoning effort|Background):/})).toHaveCount(0)
  await picker.click()
  await panel.getByText('Seedream 5.5',{exact:true}).click()
  await page.getByRole('button',{name:'Resolution: 1K'}).click()
  await page.getByRole('menuitemradio',{name:'1.5K'}).click()
  await expect(page.getByRole('button',{name:'Background: Auto'})).toBeVisible()
  const controls = page.locator('.dock-tools .format-trigger')
  expect(await controls.evaluateAll(buttons => buttons.map(button => button.getAttribute('title'))))
    .toEqual(['Resolution','Aspect ratio','Background','File format'])
  await page.getByRole('button',{name:'File format: PNG'}).click()
  await expect(page.getByRole('menuitemradio')).toHaveCount(2)
  await page.getByRole('menuitemradio',{name:'JPEG'}).click()
  await page.getByRole('button',{name:'Background: Auto'}).click()
  const pngQuote = page.waitForRequest(req => req.url().endsWith('/api/studio/quote') &&
    req.postDataJSON().fileFormat === 'png' && req.postDataJSON().settings.background === 'Transparent')
  await page.getByRole('menuitemradio',{name:'Transparent'}).click()
  await pngQuote
  await expect(page.getByRole('button',{name:/^File format:/})).toHaveCount(0)
  await page.getByRole('button',{name:'Background: Transparent'}).click()
  await page.getByRole('menuitemradio',{name:'Opaque'}).click()
  await expect(page.getByRole('button',{name:'File format: JPEG'})).toBeVisible()
})
