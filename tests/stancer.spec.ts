import {test,expect} from '@playwright/test'
import {createHmac,randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {initializeWallet,walletMode,walletSnapshot} from '../lib/studio-wallet'
import {beginCheckout,confirmOrder} from '../lib/studio-checkout'
import {syncStancer,validStancerSignature,reconcileStancerEvent} from '../lib/stancer'

const hookSecret='ab'.repeat(32)
function signature(raw:string,t=Math.floor(Date.now()/1000)){
  return 't='+t+',v1='+createHmac('sha256',Buffer.from(hookSecret,'hex')).update(t+'.'+raw).digest('hex')
}

test('Stancer checks the exact raw payload and rejects stale or altered events',()=>{
  const body='{"ok": true}'
  expect(validStancerSignature(body,signature(body),hookSecret)).toBe(true)
  expect(validStancerSignature(body+' ',signature(body),hookSecret)).toBe(false)
  expect(validStancerSignature(body,signature(body,Math.floor(Date.now()/1000)-120),hookSecret)).toBe(false)
  expect(validStancerSignature(body,'t=none,v1=bogus',hookSecret)).toBe(false)
})

test('Stancer binds amount, currency, customer, environment and provider, and reconciles refunds once',async()=>{
  const db=new DatabaseSync(':memory:')
  db.exec('CREATE TABLE quotes(id TEXT PRIMARY KEY)')
  initializeWallet(db)
  const owner=randomUUID(),id=randomUUID(),ref='pi_'+'a'.repeat(24),payment='paym_'+'b'.repeat(24)
  const origin='http://127.0.0.1:13576',url='https://payment.stancer.com/payment_intents/'+ref
  const fixture={id:ref,payment,url,order_id:id,currency:'usd',amount:500,status:'authorized'}
  const original=global.fetch,env=process.env
  let refund=0,disputed=false
  const balance=()=>walletSnapshot(db,owner,'test').available
  try{
    process.env={...env,ESQUISSE_CHECKOUT_PROVIDER:'stancer',ESQUISSE_WALLET_MODE:'test',STANCER_SECRET_KEY:'sprod_invalid'}
    expect(walletMode()).toBeUndefined()
    global.fetch=async (input,init)=>{
      const u=new URL(String(input))
      expect(u.origin).toBe('https://api.stancer.com')
      if(init?.method==='POST')expect(new Headers(init.headers).get('idempotency-key')).toBe(id)
      if(u.pathname.endsWith('/refunds'))return Response.json({refunds:refund?[{id:'ref1',payment,status:'refunded',amount:refund,currency:'usd'}]:[]})
      if(u.pathname.endsWith('/disputes'))return Response.json({disputes:disputed?[{}]:[]})
      return Response.json(fixture)
    }
    const start=()=>beginCheckout(db,owner,'test',id,500,origin)
    await expect(start()).rejects.toThrow('test key')
    process.env.STANCER_SECRET_KEY='stest_fixture'
    fixture.url='https://example.test/payment_intents/'+ref
    await expect(start()).rejects.toThrow('Invalid Stancer checkout')
    fixture.url=url
    expect(await Promise.all([start(),start()])).toEqual([{url},{url}])
    await expect(beginCheckout(db,owner,'live',randomUUID(),500,origin)).rejects.toThrow()
    await expect(beginCheckout(db,owner,'test',id,600,origin)).rejects.toThrow()
    process.env.ESQUISSE_CHECKOUT_PROVIDER='stripe'
    await expect(start()).rejects.toThrow('Provider changed')
    expect(await confirmOrder(db,'test',id,owner)).toBe(false)
    process.env.ESQUISSE_CHECKOUT_PROVIDER='stancer'
    expect(await syncStancer(db,id,owner)).toMatchObject({pending:true,paid:false})
    fixture.status='captured'
    expect(await syncStancer(db,id,'other')).toEqual({paid:false})
    fixture.amount=100
    await expect(syncStancer(db,id,owner)).rejects.toThrow()
    fixture.amount=500;fixture.currency='eur'
    await expect(syncStancer(db,id,owner)).rejects.toThrow()
    fixture.currency='usd';fixture.order_id=randomUUID()
    await expect(syncStancer(db,id,owner)).rejects.toThrow()
    fixture.order_id=id
    expect(balance()).toBe(0)
    const event=()=>reconcileStancerEvent(db,{type:'payment.succeeded',data:{id:payment,payment_intent:ref}})
    await Promise.all([event(),event(),syncStancer(db,id,owner)])
    expect(balance()).toBe(5000000)
    expect(walletSnapshot(db,owner,'live').available).toBe(0)
    refund=200
    await reconcileStancerEvent(db,{type:'refund.created',data:{id:'ref1',payment}})
    expect(balance()).toBe(3000000)
    refund=0
    await event()
    expect(balance()).toBe(3000000)
    disputed=true
    await event()
    expect(balance()).toBe(0)
  }finally{process.env=env;global.fetch=original;db.close()}
})

test('Stancer hosted checkout → pending → capture → simulated Muse with no real charge',async({page,baseURL})=>{
  test.skip(process.env.ESQUISSE_TEST_WALLET!=='stancer')
  const headers={Origin:baseURL!,'X-Forwarded-For':'192.0.2.184'}
  const signup=await page.request.post('/api/auth/sign-up/email',{headers,
    data:{name:'Checkout test',email:randomUUID()+'@example.test',password:'Test-password-1234'}})
  expect(signup.ok()).toBe(true)
  const wallet=async()=>await (await page.request.get('/api/account/wallet')).json()
  expect(await wallet()).toMatchObject({provider:'stancer',mode:'test',available:0})
  await page.route('https://payment.stancer.com/**',r=>r.fulfill({contentType:'text/html',body:'Test provider'}))
  await page.goto('/top-up')
  const confirmation=page.waitForRequest(r=>r.url().endsWith('/api/account/wallet')&&r.method()==='POST')
  await page.getByRole('button',{name:'Stancer · Test'}).click()
  const id=(await confirmation).postDataJSON().id
  const ref='pi_'+id.replaceAll('-','').slice(0,24)
  await expect(page).toHaveURL('https://payment.stancer.com/payment_intents/'+ref)
  await page.goto('/top-up?order='+id)
  await expect(page.getByText('Payment processing.',{exact:false})).toBeVisible()
  expect((await wallet()).available).toBe(0)
  const data=JSON.stringify({type:'payment_intent.updated',data:{id:ref}})
  const hook=(sig:string)=>page.request.post('/api/stancer/webhook',{data,headers:{'Stancer-Signature':sig}})
  expect((await hook('bad')).status()).toBe(400)
  expect((await wallet()).available).toBe(0)
  expect((await hook(signature(data))).ok()).toBe(true)
  await page.getByRole('button',{name:'Check pending Stancer payments'}).click()
  await expect(page.getByRole('heading',{name:'$5.00'})).toBeVisible()
  expect((await hook(signature(data))).ok()).toBe(true)
  expect(await wallet()).toMatchObject({available:5000000,pending:[]})
  await page.goto('/image?model=muse-image-2.0')
  await expect(page.getByText(/Simulation · Test balance/)).toBeVisible()
  await page.locator('#prompt').fill('Window light')
  page.once('dialog',dialog=>dialog.accept())
  await page.getByRole('button',{name:/^Generate/}).click()
  await expect.poll(async()=> (await wallet()).available).toBe(4993500)
})
