import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import path from 'node:path'

test('Esquisse keys isolate accounts, reserve credit once and refund rejected requests', async ({page,request,baseURL}) => {
  const signup = await page.request.post('/api/auth/sign-up/email',{headers:{Origin:baseURL!, 'X-Forwarded-For':'192.0.2.41'},
    data:{name:'API creator',email:randomUUID()+'@example.test',password:'test-gateway-password'}})
  expect(signup.ok()).toBe(true)
  const owner = (await signup.json()).user.id
  await page.goto('/more/api')
  await page.getByLabel('Key name').fill('App test')
  await page.getByRole('button',{name:'Create key'}).click()
  const key = await page.getByLabel('New API key').inputValue()
  expect(key.startsWith('esq_')).toBe(true)
  const account = async () => (await page.request.get('/api/account/keys')).json()
  const keys = await account()
  expect(JSON.stringify(keys)).not.toContain(key)
  expect(keys.available_usd_cents).toBe(0)
  const auth = {Authorization:'Bearer '+key}
  const submit = (nonce:string, model:string, prompt:string) => request.post('/v1/images/generations',{
    headers:{...auth,'Idempotency-Key':nonce},data:{model,prompt}})
  const demo = await submit('free','esquisse-demo','Window light')
  expect(demo.ok()).toBe(true)
  const preview = await demo.json()
  expect(preview.receipt.chargedCents).toBe(0)
  expect((await request.get(preview.image_url)).status()).toBe(401)
  const other = await request.post('/api/auth/sign-up/email',{headers:{Origin:baseURL!, 'X-Forwarded-For':'192.0.2.42'},
    data:{name:'Other creator',email:randomUUID()+'@example.test',password:'other-gateway-password'}})
  expect(other.status()).toBe(200)
  const otherKey = await (await request.post('/api/account/keys',{headers:{Origin:baseURL!},data:{name:'Other app'}})).json()
  expect((await request.get(preview.image_url,{headers:{Authorization:'Bearer '+otherKey.key}})).status()).toBe(404)
  expect((await submit('paid','nano-banana-pro','Draw a bottle')).status()).toBe(402)
  const db = new DatabaseSync(path.join(process.env.ESQUISSE_TEST_DATA_DIR!, 'studio.sqlite'))
  try {
    db.prepare('INSERT INTO api_credit_grants VALUES(?,?,?)').run(randomUUID(),owner,6)
    expect((await submit('rejected','nano-banana-pro','Reject image')).status()).toBe(502)
    expect((await account()).available_usd_cents).toBe(6)
    const calls = await Promise.all(['paid','second'].map(n => submit(n,'nano-banana-pro','Draw a bottle')))
    expect(calls.map(c=>c.status()).sort()).toEqual([200,402])
    const winner = calls[0].ok() ? 0 : 1
    const receipt = await calls[winner].json()
    expect(receipt.receipt.quote).toMatchObject({supplier:'Rendergrid',providerCents:4,studioCents:2,totalCents:6})
    expect(receipt.receipt.chargedCents).toBe(6)
    expect((await account()).available_usd_cents).toBe(0)
    const nonce = ['paid','second'][winner]
    expect((await (await submit(nonce,'nano-banana-pro','Draw a bottle')).json()).id).toBe(receipt.id)
    expect((await submit(nonce,'nano-banana-pro','Different prompt')).status()).toBe(409)
    expect((await request.get(receipt.image_url,{headers:auth})).headers()['content-type']).toBe('image/png')
  } finally { db.close() }
  await page.getByRole('button',{name:'Done',exact:true}).click()
  await page.getByRole('button',{name:'Revoke',exact:true}).click()
  await page.getByRole('button',{name:'Confirm revocation'}).click()
  await expect(page.getByRole('button',{name:'Revoke',exact:true})).toHaveCount(0)
  expect((await submit('invalid','esquisse-demo','Window light')).status()).toBe(401)
})
