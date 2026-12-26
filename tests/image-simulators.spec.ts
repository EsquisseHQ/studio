import { randomUUID } from 'node:crypto'
import { test, expect } from '@playwright/test'

const names = ['Esquisse Bloom', 'Esquisse Grain', 'Esquisse Ink']
const catalog = ['Muse Image 2.0',...names]
const oldModels = /Nano Banana|Seedream|GPT Image|FLUX 1|Esquisse Demo|esquisse-demo/i

test('image catalog, pricing, API and wallet share the same three simulators', async ({page}) => {
  for (const url of ['/models?media=image','/pricing','/pricing?channel=api','/pricing?view=breakdown','/pricing?view=compare','/more/api','/more/api?view=pricing','/top-up']) {
    await page.goto(url)
    const body = page.locator('body')
    for (const name of names) await expect(body, url).toContainText(name)
    expect(await body.innerText(), url).not.toMatch(oldModels)
  }
})

for (const name of names) test(name+' generates locally without a debit', async ({page}) => {
  await page.goto('/image')
  await page.locator('.creation-dock .model-trigger[aria-haspopup="dialog"]:not(.format-trigger)').click()
  await expect(page.locator('.model-option strong')).toHaveText(catalog)
  await page.locator('.model-option').filter({hasText:name}).click()
  await page.locator('#prompt').fill('Amber glass in morning light')
  const result = page.waitForResponse(r=>r.url().endsWith('/v1/images/generations') && r.request().method()==='POST')
  await page.locator('.creation-dock button.generate').click()
  const response = await result
  expect(response.ok(), await response.text()).toBeTruthy()
  expect(await response.json()).toMatchObject({
    model:name, simulated:true, chargedCents:0, quote:{modelId:name.toLowerCase().replace(' ','-')}
  })
})

test('old paid models cannot be quoted and stale links use Bloom', async ({page}) => {
  await page.goto('/image?model=flux')
  await expect(page.locator('.creation-dock .model-trigger[aria-haspopup="dialog"]:not(.format-trigger)')).toContainText(names[0])
  for (const model of ['flux','nano-rendergrid','seedream-5.5']) {
    const status = await page.evaluate(async model=>(await fetch('/api/studio/quote',{
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({format:'1:1',model})
    })).status,model)
    expect(status).toBe(400)
  }
})

test('global image search opens each simulator by its canonical URL', async ({page}) => {
  await page.goto('/')
  await page.getByRole('button',{name:'Search',exact:true}).click()
  await page.locator('.studio-filters').getByText('Models',{exact:true}).click()
  await page.locator('.model-filters').getByText('Image',{exact:true}).click()
  const results = page.locator('.search-model-list a')
  await expect(results.locator('strong')).toHaveText(catalog)
  for(const [index,name] of catalog.entries())
    await expect(results.nth(index)).toHaveAttribute('href','/image?model='+name.toLowerCase().replaceAll(' ','-'))
})

test('developer API accepts only simulators, keeps the old free alias and debits nothing', async ({request,baseURL}) => {
  const headers = {Origin:baseURL!,'X-Forwarded-For':'192.0.2.183'}
  const signup = await request.post('/api/auth/sign-up/email',{headers,
    data:{name:'Simulator test',email:randomUUID()+'@example.test',password:'simulator-test-password'}})
  expect(signup.ok()).toBe(true)
  const key = await (await request.post('/api/account/keys',{headers,data:{name:'Simulators'}})).json()
  const submit = (model:string) => request.post('/v1/images/generations',{
    headers:{Authorization:'Bearer '+key.key,'Idempotency-Key':model},data:{model,prompt:'Amber glass'}})
  for(const name of [...names,'Esquisse Demo']) {
    const model = name.toLowerCase().replace(' ','-')
    const response = await submit(model)
    expect(response.ok(),await response.text()).toBeTruthy()
    const result = await response.json()
    expect(result.receipt).toMatchObject({model:model==='esquisse-demo'?names[0]:name,simulated:true,chargedCents:0,quote:{totalCents:0}})
    expect((await (await submit(model)).json()).id).toBe(result.id)
  }
  expect((await submit('nano-banana-pro')).status()).toBe(400)
})

test('price rows expand to the supported resolutions and keep the original price links',async({page})=>{
  await page.goto('/pricing?category=image')
  for(const name of catalog){
    const row=page.locator('.pc-model').filter({hasText:name})
    await row.click()
    await expect(page.locator('.pc-variant .pc-model')).toHaveText(name===catalog[0]?
      ['1 image · 2K · 1:1']:['1 image · 2K · 1:1','1 image · 4K · 1:1'])
    await page.locator('.pc-variant .pc-price-link').first().click()
    await expect(page.locator('.pc-dialog')).toContainText(name)
    await page.keyboard.press('Escape')
    await row.click()
    await expect(page.locator('.pc-variant')).toHaveCount(0)
  }
})
