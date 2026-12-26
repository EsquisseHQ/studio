import {test,expect} from '@playwright/test'
import {randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {initializeWallet,reserveMuse,settleMuse,walletSnapshot} from '../lib/studio-wallet'
import {beginCheckout,confirmOrder,stripeClient} from '../lib/studio-checkout'
import {museModel,viaToAPIs} from '../lib/studio-image-models'
import {defaults} from '../lib/image-settings'
import type {Quote} from '../lib/types'

function database(){
  const db=new DatabaseSync(':memory:')
  db.exec('CREATE TABLE quotes(id TEXT PRIMARY KEY)')
  initializeWallet(db)
  return db
}

test('wallet isolates real and simulated funds and releases undelivered slots',async()=>{
  test.skip(!viaToAPIs)
  const db=database()
  const owner=randomUUID(),id=randomUUID(),deposit=randomUUID()
  try{
    await beginCheckout(db,owner,'local',deposit,500,'http://localhost')
    await beginCheckout(db,owner,'local',deposit,500,'http://localhost')
    expect(walletSnapshot(db,owner,'live').available).toBe(0)
    expect(walletSnapshot(db,'other','local').available).toBe(0)
    expect(walletSnapshot(db,owner,'local').available).toBe(5000000)
    db.prepare('INSERT INTO quotes VALUES(?)').run(id)
    const quote={id,wallet:'local',settings:{...defaults,count:2},totalCents:1.30,providerCents:0.96} as Quote
    expect(reserveMuse(db,owner,quote)).toBeUndefined()
    expect(walletSnapshot(db,owner,'local')).toMatchObject({available:4987000,held:13000})
    settleMuse(db,quote,1)
    expect(walletSnapshot(db,owner,'local')).toMatchObject({available:4993500,held:0})
    expect(()=>settleMuse(db,quote,1)).toThrow()
    expect(reserveMuse(db,'other',quote)).toContain('Insufficient')
  }finally{db.close()}
})

test('Stripe return is bound to an existing paid order, including refunds',async()=>{
  const db=database(),id=randomUUID(),owner=randomUUID()
  db.prepare("INSERT INTO studio_orders(id,owner,mode,cents,created,session) VALUES(?,?,'test',500,0,'cs_test')").run(id,owner)
  const fixture={id:'cs_test',metadata:{studio_order:id},client_reference_id:id,mode:'payment',status:'complete',
    payment_status:'unpaid',livemode:false,amount_total:500,currency:'usd',payment_intent:{id:'pi_test',
    status:'succeeded',amount_received:500,currency:'usd',latest_charge:{payment_intent:'pi_test',paid:true,amount_refunded:0}}}
  const client={checkout:{sessions:{retrieve:async()=>fixture}}} as unknown as ReturnType<typeof stripeClient>
  const sync=(user:string=owner)=>confirmOrder(db,'test',id,user,client)
  try {
    expect(await sync()).toBe(false)
    fixture.payment_status='paid'
    expect(await sync('other')).toBe(false)
    fixture.amount_total=100
    expect(await sync()).toBe(false)
    fixture.amount_total=500
    expect(await Promise.all([sync(),sync()])).toEqual([true,true])
    expect(walletSnapshot(db,owner,'test').available).toBe(5000000)
    fixture.payment_intent.latest_charge.amount_refunded=250
    await sync()
    expect(walletSnapshot(db,owner,'test').available).toBe(2500000)
    expect(walletSnapshot(db,owner,'live').available).toBe(0)
  }finally{db.close()}
})

test('local account → top up → Muse preview → gallery → deletion',async({page,baseURL})=>{
  test.skip(process.env.ESQUISSE_TEST_WALLET!=='local'||!viaToAPIs)
  const headers={Origin:baseURL!,'X-Forwarded-For':'192.0.2.182'}
  const email=randomUUID()+'@example.test',password='Test-password-1234'
  const post=(path:string,data:object)=>page.request.post(path,{headers,data})
  const wallet=async()=>await (await page.request.get('/api/account/wallet')).json()
  expect((await page.request.get('/api/account/wallet')).status()).toBe(401)
  const signup=await post('/api/auth/sign-up/email',{email,password,name:'Trial'})
  expect(signup.status()).toBe(200)
  expect(await wallet()).toMatchObject({mode:'local',available:0})
  const quote=async()=>await (await post('/api/studio/quote',{model:museModel.id,format:'1:1',settings:defaults})).json()
  const q=await quote()
  expect(q).toMatchObject({wallet:'local',totalCents:0.65})
  const generate=()=>post('/api/studio/generate',{quoteId:q.id,prompt:'Glass'})
  expect((await generate()).status()).toBe(402)
  expect((await post('/api/account/wallet',{action:'checkout',mode:'live',cents:500,id:randomUUID()})).status()).toBe(409)
  await page.goto('/top-up')
  await page.getByRole('button',{name:'Add test credits'}).click()
  await expect(page.getByRole('heading',{name:'$5.00'})).toBeVisible()
  const results=await Promise.all([generate(),generate()])
  expect(results.every(r=>r.ok())).toBe(true)
  expect(await (await generate()).json()).toMatchObject({simulated:true,chargedCents:0})
  expect(await wallet()).toMatchObject({available:4993500,held:0})
  await page.goto('/image?model=muse-image-2.0')
  await expect(page.getByText(/Simulation · Test balance/)).toBeVisible()
  await page.locator('#prompt').fill('Window light')
  page.once('dialog',dialog=>dialog.accept())
  await page.getByRole('button',{name:/^Generate/}).click()
  await expect.poll(async()=> (await wallet()).available).toBe(4987000)
  await post('/api/auth/sign-out',{})
  expect((await page.request.get('/api/studio/image?id='+q.id)).status()).toBe(404)
  expect((await post('/api/auth/sign-in/email',{email,password})).ok()).toBe(true)
  expect(await (await page.request.get('/api/studio/gallery')).json()).toHaveLength(2)
  expect((await post('/api/auth/delete-user',{password:'incorrect-password'})).ok()).toBeFalsy()
  expect((await post('/api/auth/delete-user',{password})).ok()).toBeTruthy()
  expect((await post('/api/auth/sign-in/email',{email,password})).ok()).toBeFalsy()
  expect((await page.request.get('/api/studio/image?id='+q.id)).status()).toBe(404)
})
