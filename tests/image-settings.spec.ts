import { expect, test } from '@playwright/test'
import sharp from 'sharp'

const base = {quality:'Auto', resolution:'1K', background:'Auto', count:1}

test('a mobile creator exports two distinct transparent 2K variations and recovers the batch', async ({ page, request }) => {
  await page.setViewportSize({width:390, height:844})
  await page.goto('/image?model=demo')
  async function choose(label: string, option: string) {
    await page.getByRole('button', {name:new RegExp('^' + label + ':')}).click()
    await page.getByRole('menuitemradio', {name:option, exact:true}).click()
  }
  await choose('Aspect ratio', '16:9')
  await choose('File format', 'WEBP')
  await choose('Quality', 'High')
  await choose('Resolution', '2K')
  await choose('Background', 'Transparent')
  await page.getByRole('button', {name:'More images'}).click()
  await expect(page.getByRole('button', {name:/Generate 2/})).toContainText('Free demo')
  await page.getByLabel('Description', {exact:true}).fill('Two glass bottles')
  await page.getByRole('button', {name:/Generate 2/}).click()
  const files = page.getByRole('link', {name:'Download WEBP'})
  await expect(files).toHaveCount(2)
  const urls = await files.evaluateAll(links => links.map(link => (link as HTMLAnchorElement).href))
  const images = await Promise.all(urls.map(async url => (await request.get(url)).body()))
  expect(images[0].equals(images[1])).toBe(false)
  const rgba = await sharp(images[0]).raw().toBuffer({resolveWithObject:true})
  expect(rgba.info).toMatchObject({width:2048,height:1152,channels:4})
  expect(rgba.data[3]).toBe(0)
  expect(rgba.data[(576 * 2048 + 1024) * 4 + 3]).toBe(255)
  const id = new URL(urls[0]).searchParams.get('id')
  const receipt = await (await request.get('/api/studio/receipt?id=' + id)).json()
  expect(receipt.quote.totalCents).toBeCloseTo(21.6)
  expect(receipt.chargedCents).toBe(0)
  expect(receipt.quote.settings).toEqual({quality:'High',resolution:'2K',background:'Transparent',count:2})
  const replay = await (await request.post('/api/studio/generate', {data:{quoteId:receipt.quote.id,prompt:receipt.prompt}})).json()
  expect([replay.id, replay.variations[0].id].sort()).toEqual(urls.map(url => new URL(url).searchParams.get('id')).sort())
  await page.reload()
  await expect(files).toHaveCount(2)
  await choose('File format', 'JPEG')
  await page.getByRole('button', {name:/^Background:/}).click()
  await expect(page.getByRole('menuitemradio', {name:'Transparent'})).toHaveCount(0)
  await page.keyboard.press('Escape')
  await chooseModel()
  await expect(page.getByRole('button', {name:/^Quality:/})).toHaveCount(0)
  async function chooseModel() {
    await page.getByRole('button', {name:/^Model:/}).click()
    await page.getByRole('dialog').getByRole('button', {name:/Muse Image 2/}).click()
  }
})

test('4K exports preserve aspect ratio and the API rejects incompatible settings', async ({request}) => {
  const quote = (model:string, settings:typeof base, fileFormat = 'jpeg') =>
    request.post('/api/studio/quote', {data:{model, settings, fileFormat, format:'9:16'}})
  for (const settings of [{...base, count:5}, {...base, background:'Transparent'}])
    expect((await quote('demo', settings)).status()).toBe(400)
  for (const settings of [{...base, quality:'Max'}, {...base, resolution:'4K'}, {...base, count:2}])
    expect((await quote('flux', settings)).status()).toBe(400)
  const accepted = await (await quote('demo', {...base, resolution:'4K', background:'Opaque', quality:'Max'})).json()
  const result = await (await request.post('/api/studio/generate', {data:{quoteId:accepted.id, prompt:'Tall bottle'}})).json()
  const image = await (await request.get('/api/studio/image?id=' + result.id)).body()
  expect(await sharp(image).metadata()).toMatchObject({width:2160,height:3840,format:'jpeg',hasAlpha:false})
})
