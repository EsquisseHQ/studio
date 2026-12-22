import { test, expect, type APIRequestContext } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import path from 'node:path'
import { chooseRoute, type RouteOption } from '../lib/regie-routing'

const url = '/api/account/providers'
const view = '/more/api?view=providers'

test('public demo routes across two sample providers without keys or provider requests',async({page})=>{
  const calls:string[]=[]
  await page.route('**/api/auth/get-session*',route=>route.fulfill({status:503,json:{message:'Public demo'}}))
  page.on('request',req=>{if(req.url().includes('/api/account/providers') || req.method()==='POST') calls.push(req.url())})
  await page.setViewportSize({width:390,height:844})
  await page.goto('/pricing?category=image&compare=1&provider=WaveSpeed&provider=fal')
  for(const name of ['fal','WaveSpeed']) {
    await page.getByRole('button',{name:'Connect '+name}).click()
    const dialog=page.getByRole('dialog',{name:'Connect '+name})
    await expect(dialog.locator('input')).toHaveCount(0)
    await dialog.getByRole('button',{name:'Connect demo'}).click()
    await expect(page.getByRole('button',{name:'Demo '+name})).toBeVisible()
  }
  await page.goto(view)
  await expect(page.locator('.byok')).toContainText('Public demo')
  await expect(page.locator('.byok')).toContainText('$150.00')
  await page.getByRole('link',{name:'Try Régie',exact:true}).click()
  await page.getByRole('textbox',{name:'Prompt',exact:true}).fill('Dessine une image')
  await page.getByRole('button',{name:'Provider: Esquisse'}).click()
  const priority=page.getByLabel('Provider routing')
  await priority.selectOption('cost')
  await expect(page.locator('.pg-route-info')).toContainText('fal · Demo')
  await priority.selectOption('quality')
  await expect(page.locator('.pg-route-info')).toContainText('WaveSpeed · Demo')
  await expect(page.locator('.pg-route-info')).toContainText('4K')
  await priority.selectOption('availability')
  await expect(page.locator('.pg-route-info')).toContainText('Latest balance check')
  await expect(page.getByRole('dialog',{name:'Choose provider'})).toBeInViewport({ratio:1})
  expect(calls).toEqual([])
})

test('Pricing connects a supported provider in place and Régie uses it in previews',async({page,baseURL})=>{
  await signup(page.request,baseURL!,87)
  await page.goto('/pricing?category=image&compare=1&provider=WaveSpeed&provider=Krea')
  const matrix=page.getByRole('table',{name:'Prices by provider'})
  await expect(matrix.getByRole('button',{name:'Connect Krea'})).toHaveCount(0)
  await matrix.getByRole('button',{name:'Connect WaveSpeed'}).click()
  const dialog=page.getByRole('dialog',{name:'Connect WaveSpeed'})
  await dialog.getByLabel('API key').fill('wavespeed-fixture')
  await dialog.getByText('Verify & connect').click()
  await expect(matrix.getByRole('button',{name:'Connected WaveSpeed'})).toBeVisible()
  await page.goto('/more/api?view=pricing&compare=1&provider=OpenRouter')
  await page.getByRole('button',{name:'Connect OpenRouter'}).click()
  await page.getByLabel('API key',{exact:true}).fill('sk-or-full-fixture')
  await page.getByText('Verify & connect').click()
  await expect(page.getByRole('button',{name:'Connected OpenRouter'})).toBeVisible()
  const offers=await (await page.request.get(url+'?view=regie')).json()
  expect(offers.options.some((o:RouteOption)=>o.provider==='OpenRouter')).toBe(true)
  expect(JSON.stringify(offers)).not.toMatch(/sealed|fixture/)
  await page.goto('/agent')
  await page.getByRole('button',{name:'Provider: Esquisse'}).click()
  await page.getByLabel('Provider routing').selectOption('cost')
  await page.keyboard.press('Escape')
  const prompt=page.getByRole('textbox',{name:'Prompt',exact:true})
  await prompt.fill('Write a tagline')
  await expect(page.locator('.pg-route-info')).toContainText('OpenRouter')
  await prompt.press('Enter')
  await expect(page.getByRole('region',{name:'Request preview'})).toContainText('Lowest cost')
  await page.reload()
  await expect(page.getByRole('button',{name:'Provider: OpenRouter Auto'})).toBeVisible()
})

test('Régie ranks matching routes only and skips expired or underfunded options',()=>{
  const now=Date.now()
  const base:RouteOption={provider:'fal',checked:now-2000,expires:now+3600,price:.04,balance:5,model:'Seedream',kind:'image',id:'a',unit:'1 image · 1K · 1:1',quality:1024}
  const options=[base,{...base,provider:'WaveSpeed',price:.09,quality:4096,unit:'1 image · 4K · 1:1',checked:now},
    {...base,provider:'expired',expires:now-1,price:0},{...base,provider:'empty',balance:0,price:.01}]
  expect(chooseRoute(options,'cost','auto','une image','auto',now).provider).toBe('fal')
  expect(chooseRoute(options,'quality','auto','une image','auto',now).provider).toBe('WaveSpeed')
  expect(chooseRoute(options,'availability','image','','auto',now).provider).toBe('WaveSpeed')
  expect(chooseRoute(options,'cost','image','4K','auto',now).provider).toBe('WaveSpeed')
  expect(chooseRoute(options,'cost','auto','une vidéo','auto',now).provider).toBeUndefined()
})
async function signup(request:APIRequestContext,Origin:string,client=83) {
  const signup = await request.post('/api/auth/sign-up/email',{headers:{Origin,'X-Forwarded-For':'192.0.2.'+client},
    data:{name:'Provider test',email:randomUUID()+'@example.test',password:'test-provider-password'}})
  expect(signup.status()).toBeGreaterThanOrEqual(200)
  expect(signup.status()).toBeLessThan(300)
  return (await signup.json()).user.id
}

test('Providers sits between keys and analytics and requires sign-in',async({page,baseURL})=>{
  await page.goto(view)
  const links = await page.locator('#api-links a').allTextContents()
  expect(links.slice(5,8)).toEqual(['API keys','Providers','Analytics'])
  await expect(page.locator('#api-links [aria-current]')).toHaveText('Providers')
  await page.getByRole('button',{name:'Connect fal'}).click()
  await page.getByRole('button',{name:'Sign in to connect'}).click()
  await expect(page.getByRole('heading',{name:'Sign in to Esquisse'})).toBeVisible()
  expect((await page.request.get(url)).status()).toBe(401)
  expect((await page.request.post(url,{headers:{Origin:baseURL!},data:{}})).status()).toBe(401)
})

test('verified balances, encrypted credentials, default and per-key overrides survive reload',async({page,baseURL})=>{
  const headers = {Origin:baseURL!}
  const owner = await signup(page.request,baseURL!)
  expect((await page.request.post('/api/account/keys',{headers,data:{name:'Studio test'}})).ok()).toBe(true)
  await page.goto(view)
  const app = page.locator('.byok')
  const dialog = page.locator('.byok-dialog')
  await app.getByRole('button',{name:'Connect WaveSpeed'}).click()
  const key = dialog.locator('input')
  await key.fill('bad-fixture')
  await dialog.getByText('Verify & connect').click()
  await expect(dialog.getByRole('alert')).toContainText('rejected')
  await expect(key).toHaveValue('')
  await key.fill('wavespeed-fixture')
  await dialog.getByText('Verify & connect').click()
  await expect(app).toContainText('$12.34')
  const db = new DatabaseSync(path.join(process.env.ESQUISSE_TEST_DATA_DIR!, 'studio.sqlite'))
  try {
    const row = db.prepare('SELECT * FROM api_providers WHERE owner=?').get(owner)!
    expect(row.sealed).toBeTruthy()
    expect(JSON.stringify(row)).not.toContain('wavespeed-fixture')
  } finally { db.close() }
  const metadata = await page.request.get(url)
  expect(metadata.headers()['cache-control']).toContain('no-store')
  expect(await metadata.text()).not.toMatch(/sealed|fixture/)
  await app.getByLabel('Default provider').selectOption('wavespeed')
  await expect(app.getByRole('status')).toHaveText('Preference saved')
  await app.getByLabel('Provider for Studio test').selectOption('esquisse')
  await expect(app.getByLabel('Provider for Studio test')).toHaveValue('esquisse')
  await page.reload()
  await expect(app.getByLabel('Default provider')).toHaveValue('wavespeed')
  await expect(app.getByLabel('Provider for Studio test')).toHaveValue('esquisse')
  await page.setViewportSize({width:375,height:812})
  await expect(page.locator('#api-links [aria-current]')).toBeInViewport({ratio:1})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375)
  await app.getByRole('button',{name:'Refresh WaveSpeed balance'}).click()
  await expect(app.locator('.byok-status')).toContainText('Connected')
  await app.getByRole('button',{name:'Manage WaveSpeed'}).click()
  await dialog.getByText('Disconnect',{exact:true}).click()
  await dialog.getByText('Confirm disconnect').click()
  await expect(app.getByLabel('Default provider')).toHaveValue('esquisse')
  await expect(app.getByRole('button',{name:'Connect WaveSpeed'})).toBeEnabled()
  expect((await (await page.request.get(url)).json()).connections).toHaveLength(0)
})

test('accounts isolated, balance and allowance kept separate, failed key replacement preserves previous key',async({page,request,baseURL})=>{
  await signup(request,baseURL!,84)
  const headers = {Origin:baseURL!}
  const submit = (data:Record<string,string>)=>request.post(url,{headers,data})
  const connect = (provider:string,secret:string)=>submit({action:'connect',provider,secret})
  expect((await request.post(url,{headers:{Origin:'https://example.test'},data:{}})).status()).toBe(403)
  expect((await connect('unknown','bad-fixture')).status()).toBe(400)
  expect((await connect('fal','esq_test-fixture')).status()).toBe(400)
  expect((await submit({action:'route',scope:'default',provider:'fal'})).status()).toBe(409)
  expect((await (await connect('fal','fal:fixture')).json()).connections[0].balance).toBe(0)
  expect((await (await connect('openrouter','sk-or-full-fixture')).json()).connections).toContainEqual(expect.objectContaining({balance:75.75,allowance:0}))
  expect((await (await connect('openrouter','sk-or-limited-fixture')).json()).connections).toContainEqual(expect.objectContaining({balance:4,allowance:1}))
  expect((await connect('openrouter','bad-fixture')).status()).toBe(422)
  expect((await submit({action:'refresh',provider:'openrouter'})).ok()).toBe(true)
  await signup(page.request,baseURL!,85)
  expect((await (await page.request.get(url)).json()).connections).toHaveLength(0)
  expect((await page.request.post(url,{headers,data:{action:'refresh',provider:'fal'}})).status()).toBe(404)
  await page.request.post('/api/account/keys',{headers,data:{name:'Private'}})
  const foreign = (await (await page.request.get(url)).json()).keys[0].id
  expect((await submit({action:'route',scope:foreign,provider:'fal'})).status()).toBe(404)
})

test('a failed refresh keeps the last known balance and blocks new preferences',async({request,baseURL})=>{
  const owner = await signup(request,baseURL!,86)
  const headers = {Origin:baseURL!}
  const submit = (data:Record<string,string>)=>request.post(url,{headers,data})
  expect((await submit({action:'connect',provider:'wavespeed',secret:'wavespeed-fixture'})).ok()).toBe(true)
  const db = new DatabaseSync(path.join(process.env.ESQUISSE_TEST_DATA_DIR!, 'studio.sqlite'))
  try { db.prepare("UPDATE api_providers SET sealed='unreadable' WHERE owner=?").run(owner) }
  finally { db.close() }
  expect((await submit({action:'refresh',provider:'wavespeed'})).status()).toBe(503)
  expect((await (await request.get(url)).json()).connections[0]).toMatchObject({stale:1,balance:12.34})
  expect((await submit({action:'route',provider:'wavespeed',scope:'default'})).status()).toBe(409)
})
