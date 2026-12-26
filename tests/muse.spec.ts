import { test, expect } from '@playwright/test'
import { randomUUID, createHash } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { museModel, viaToAPIs, museSupplier } from '../lib/studio-image-models'
import { defaults } from '../lib/image-settings'

for (const width of [1156,390]) test('Muse has only the supported controls at '+width,async ({page})=>{
  await page.setViewportSize({width,height:820})
  await page.goto('/image#prompt')
  const dock=page.locator('.creation-dock')
  await expect(dock.locator('.model-trigger')).toHaveText(['Muse Image 2.0','1K','1:1'])
  await expect(dock.getByRole('button',{name:'More images'})).toBeVisible()
  await dock.getByRole('button',{name:'Resolution: 1K'}).click()
  await expect(dock.locator('.format-panel strong')).toHaveText(['1K','2K'])
  await dock.getByRole('menuitemradio',{name:'2K'}).click()
  await dock.getByRole('button',{name:'Aspect ratio: 1:1'}).click()
  await expect(dock.locator('.format-panel strong')).toHaveCount(11)
  await dock.getByRole('menuitemradio',{name:'Auto'}).click()
  await expect(dock.locator('.model-trigger')).toHaveText(viaToAPIs?['Muse Image 2.0','2K','Auto']:['Muse Image 2.0','Auto'])
  await dock.getByRole('button',{name:'More images'}).click()
  await expect(dock.locator('.generate')).toContainText(viaToAPIs?'$0.0144':'$0.02')
  if(viaToAPIs && process.env.ESQUISSE_TEST_WALLET==='local'){
    await dock.getByRole('button',{name:/Sign in/}).click()
  }else{
    await dock.getByRole('button',{name:/Set up Muse/}).click()
    await expect(page.getByRole('dialog')).toContainText('Sign in')
    await page.getByRole('dialog').getByRole('button',{name:'Sign in',exact:true}).click()
  }
  await expect(page.getByRole('dialog',{name:'Sign in to Esquisse'})).toBeVisible()
  await page.keyboard.press('Escape')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
})

test('Muse stays in Studio pricing and requires a pilot even for a direct submission',async({page})=>{
  await page.goto('/pricing')
  await expect(page.locator('body')).toContainText(museModel.name)
  await page.goto('/pricing?channel=api')
  expect(await page.locator('body').innerText()).not.toContain(museModel.name)
  const headers={Origin:new URL(page.url()).origin}
  const data={model:museModel.id,format:'16:9',settings:{...defaults,resolution:'2K',count:3}}
  const quote=await (await page.request.post('/api/studio/quote',{headers,data})).json()
  const cost=viaToAPIs?2.16:3
  expect(quote).toMatchObject({supplier:museSupplier,missingKey:true,providerCents:cost,studioCents:0,totalCents:cost})
  expect((await page.request.post('/api/studio/generate',{headers,data:{quoteId:quote.id,prompt:'Glass'}})).status()).toBe(403)
  for(const patch of [{format:'8:1'},{fileFormat:'jpeg'},{settings:{...defaults,resolution:'4K'}}]){
    expect((await page.request.post('/api/studio/quote',{headers,data:{...data,...patch}})).status()).toBe(400)
  }
})

if (!viaToAPIs) test('Meta submits once, keeps separate references, and stores original PNGs',async()=>{
  const {quoteFor,generate,imageFor}=await import('../lib/server')
  const pilot=randomUUID()
  const env = {...process.env}
  const original=global.fetch
  const png=await sharp({create:{width:24,height:24,channels:3,background:'#ffab87'}}).png().toBuffer()
  const encoded=png.toString('base64')
  const calls:{url:string;body:Record<string,unknown>;auth:string|null}[]=[]
  try {
    process.env.ESQUISSE_DATA_DIR=mkdtempSync(path.join(tmpdir(),'muse-spec-'))
    process.env.META_MODEL_API_KEY='fixture'
    process.env.ESQUISSE_MUSE_PILOT_USER_ID=pilot
    global.fetch=async (input,init)=>{
      const body=JSON.parse(String(init?.body))
      calls.push({url:String(input),body,auth:new Headers(init?.headers).get('authorization')})
      if(body.prompt==='lost')throw Error('Network interrupted')
      if(body.prompt==='blocked')return Response.json({error:{code:'content_policy_violation',message:'private details'}},{status:400})
      return Response.json({data:Array.from({length:body.n},()=>({b64_json:encoded}))})
    }
    const q=quoteFor('16:9',museModel.id,'png',[],{...defaults,resolution:'2K',count:2},pilot)
    const result=await generate(q.id,'Glass')
    expect(result).toMatchObject({model:museModel.name,simulated:false,chargedCents:0,variations:[{width:24}]})
    expect(await generate(q.id,'Glass')).toEqual(result)
    expect(calls).toHaveLength(1)
    expect(calls[0]).toMatchObject({url:'https://api.meta.ai/v1/images/generations',auth:'Bearer fixture',
      body:{model:museModel.id,n:2,output_format:'png',size:'2048x1152',prompt:'Glass'}})
    expect(Buffer.from(imageFor(q.id)!)).toEqual(png)
    const ref={id:randomUUID(),name:'test.png',kind:'Image' as const,digest:createHash('sha256').update(png).digest('hex')}
    const edit=quoteFor('Auto',museModel.id,'png',[ref,{...ref,id:randomUUID()}],defaults,pilot)
    await generate(edit.id,'Edit',[encoded,encoded])
    expect(calls[1]).toMatchObject({url:'https://api.meta.ai/v1/images/edits',body:{size:'auto',images:[{image_url:'data:image/png;base64,'+encoded},{image_url:'data:image/png;base64,'+encoded}]}})
    const lost=quoteFor('1:1',museModel.id,'png',[],defaults,pilot)
    for(let i=0;i<2;i++)expect(await generate(lost.id,'lost')).toMatchObject({state:'review'})
    expect(calls).toHaveLength(3)
    const blocked=quoteFor('1:1',museModel.id,'png',[],defaults,pilot)
    for(let i=0;i<2;i++)expect(await generate(blocked.id,'blocked')).toMatchObject({
      state:'failed',message:'Meta moderated this request. Revise the prompt or references.'
    })
    expect(calls).toHaveLength(4)
  } finally {global.fetch=original;process.env=env}
})

if (viaToAPIs) test('ToAPIs submits each slot once, reuses uploads and keeps the original PNG on replay',async()=>{
  const {quoteFor,generate,imageFor,db}=await import('../lib/server')
  const {studioReport}=await import('../lib/studio-report')
  const {checkPendingBills}=await import('../lib/muse-costs')
  const pilot=randomUUID(),env={...process.env},original=global.fetch
  const png=await sharp({create:{width:24,height:24,channels:3,background:'red'}}).png().toBuffer()
  const ref={id:randomUUID(),name:'test.png',kind:'Image' as const,digest:createHash('sha256').update(png).digest('hex')}
  const ids:string[]=[]
  let uploads=0,downloads=0,requests=0,rechecking=false
  try {
    process.env.ESQUISSE_DATA_DIR=mkdtempSync(path.join(tmpdir(),'toapis-spec-'))
    process.env.TOAPIS_API_KEY='fixture'
    process.env.ESQUISSE_MUSE_PILOT_USER_ID=pilot
    global.fetch=async (input,init)=>{
      const url=new URL(String(input)),auth=new Headers(init?.headers).get('authorization')
      if(url.hostname==='files.toapis.com') {
        expect(auth).toBeNull()
        downloads++
        return new Response(new Uint8Array(png))
      }
      expect(url.hostname).toBe('api.toapis.com')
      expect(auth).toBe('Bearer fixture')
      if(url.pathname==='/v1/uploads/images') {
        uploads++
        expect((init?.body as FormData).get('file')).toBeTruthy()
        return Response.json({data:{url:'https://files.toapis.com/ref.png'}})
      }
      if(init?.method==='POST') {
        requests++
        const body=JSON.parse(String(init.body))
        if(body.prompt==='lost')throw Error('Network interrupted')
        if(body.prompt==='partial') {
          const second=body.client_business_id.endsWith('-2')
          return Response.json({id:'partial_'+requests,status:second?'failed':'completed',
            billing:second?{status:'refunded',cost_usd:'0'}:{status:'settled',cost_usd:'0.0048'},
            result:{data:[{url:'https://files.toapis.com/out.png'}]}})
        }
        if(body.prompt==='bad download')return Response.json({id:'failed_download',status:'completed',
          billing:{status:'settled',cost_usd:'0.0048'},result:{data:[{url:'https://unexpected.test/out.png'}]}})
        expect(body).toMatchObject({model:'muse-image-2',resolution:'2K',size:'auto',n:1,image_urls:['https://files.toapis.com/ref.png']})
        ids.push(body.client_business_id)
        return Response.json({id:'job_'+ids.length,status:'queued'})
      }
      const id=url.pathname.split('/').pop()
      const billing=id==='job_1'?{status:'settled',cost_usd:'0.0065'}:
        rechecking?{status:'settled',cost_usd:'0.007200'}:undefined
      return Response.json({id,status:'completed',billing,result:{data:[{url:'https://files.toapis.com/out.png'}]}})
    }
    const q=quoteFor('Auto',museModel.id,'png',[ref],{...defaults,resolution:'2K',count:2},pilot)
    expect(q).toMatchObject({supplier:'ToAPIs',totalCents:1.44})
    const result=await generate(q.id,'Edit',[png.toString('base64')])
    expect(result).toMatchObject({providerRequestId:'job_1',chargedCents:0,variations:[{providerRequestId:'job_2'}]})
    expect(await generate(q.id,'Edit',[png.toString('base64')])).toEqual(result)
    expect(ids).toEqual([q.id+'-1',q.id+'-2'])
    expect([uploads,downloads,requests]).toEqual([1,2,2])
    expect(Buffer.from(imageFor(q.id)!)).toEqual(png)
    expect(studioReport(db())).toMatchObject({margin:null,library:{images:2,owned:2,creators:1},
      totals:{requested:2,delivered:2,pending:1,checkable:1,debit:0,cost:6500,estimate:14400}})
    rechecking=true
    await checkPendingBills(db())
    expect(studioReport(db())).toMatchObject({margin:-13700,totals:{pending:0,cost:13700}})
    expect(JSON.stringify(studioReport(db()))).not.toContain(pilot)
    expect(JSON.stringify(result)).not.toContain('cost_usd')
    const partial=quoteFor('1:1',museModel.id,'png',[],{...defaults,count:2},pilot)
    await generate(partial.id,'partial')
    expect(studioReport(db())).toMatchObject({margin:-18500,totals:{requested:4,delivered:3,refunded:1}})
    const failed=quoteFor('1:1',museModel.id,'png',[],defaults,pilot)
    expect(await generate(failed.id,'bad download')).toMatchObject({state:'review'})
    expect(studioReport(db())).toMatchObject({margin:-23300,totals:{requested:5,delivered:3,cost:23300}})
    const lost=quoteFor('1:1',museModel.id,'png',[],defaults,pilot)
    for(let i=0;i<2;i++)expect(await generate(lost.id,'lost')).toMatchObject({state:'review'})
    expect(requests).toBe(6)
    expect(studioReport(db())).toMatchObject({margin:null,totals:{pending:1,checkable:0,cost:23300}})
  } finally {global.fetch=original;process.env=env}
})

test('Muse only shows missing local setup steps to the pilot',async()=>{
  const {museSetup}=await import('../lib/muse-provider')
  const env = {...process.env}
  try {
    delete process.env.META_MODEL_API_KEY
    delete process.env.TOAPIS_API_KEY
    delete process.env.ESQUISSE_PUBLIC_ORIGIN
    delete process.env.ESQUISSE_MUSE_PILOT_USER_ID
    delete process.env.ESQUISSE_NANO_PILOT_USER_ID
    expect(museSetup('pilot')?.museSetup).toEqual({needsKey:true,needsPilot:true})
    process.env.ESQUISSE_NANO_PILOT_USER_ID='pilot'
    expect(museSetup('guest')?.museSetup).toBeUndefined()
    expect(museSetup('pilot')?.museSetup).toEqual({needsKey:true,needsPilot:false})
    process.env[viaToAPIs?'TOAPIS_API_KEY':'META_MODEL_API_KEY']='fixture'
    expect(museSetup('pilot')).toBeUndefined()
    process.env.ESQUISSE_PUBLIC_ORIGIN='https://example.test'
    expect(museSetup('pilot')?.unavailable).toContain('local Studio only')
  } finally {process.env=env}
})

test('Muse setup links to the supplier and explains billing in French without showing a key field',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('esquisse.profile.language','fr'))
  await page.route('**/api/studio/quote',async route=>{
    const response=await route.fetch()
    await route.fulfill({response,json:{...await response.json(),missingKey:true,
      unavailable:viaToAPIs?'Set TOAPIS_API_KEY in .env.local to enable Muse.':'Set META_MODEL_API_KEY in .env.local to enable Muse.',museSetup:{needsKey:true,needsPilot:false}}})
  })
  await page.goto('/image?model=muse-image-2.0')
  await page.getByRole('button',{name:/Configurer Muse/}).click()
  const modal=page.getByRole('dialog',{name:museModel.name})
  await expect(modal.locator('a').first()).toHaveAttribute('href',viaToAPIs?'https://toapis.com/dashboard/tokens':'https://dev.meta.ai/api-keys')
  await expect(modal).toContainText(viaToAPIs?'ToAPIs décompte les crédits':'Meta facture chaque image reçue')
  await expect(modal.locator('input,code')).toHaveCount(0)
})

test('Muse asks before sending the prompt and respects cancellation', async ({page})=>{
  let submissions=0
  await page.route('**/api/studio/quote',async route=>{
    const response=await route.fetch()
    const quote=await response.json()
    await route.fulfill({response,json:{...quote,missingKey:false,unavailable:undefined}})
  })
  await page.route('**/v1/images/generations',async route=>{
    submissions++
    await route.fulfill({json:{state:'failed',id:randomUUID(),message:'Test ended'}})
  })
  await page.goto('/image?model=muse-image-2.0')
  await page.locator('#prompt').fill('Window light')
  await page.getByRole('button',{name:'More images'}).click()
  const generate=page.locator('.creation-dock .generate')
  await expect(generate).toContainText(viaToAPIs?'$0.0096':'$0.02')
  await expect(generate).toBeEnabled()
  const messages:string[]=[]
  page.on('dialog',async dialog=>{
    messages.push(dialog.message())
    if (messages.length===1) await dialog.dismiss()
    else await dialog.accept()
  })
  await generate.click()
  expect(messages[0]).toContain(museSupplier)
  expect(messages[0]).toContain(viaToAPIs?'$0.0096':'$0.02')
  expect(submissions).toBe(0)
  await generate.click()
  await expect.poll(()=>submissions).toBe(1)
})

test('switching from Muse to automatic routing keeps the draft and cannot charge the supplier',async({page})=>{
  const posts:string[]=[]
  page.on('request',r=>{if(r.method()==='POST' && !r.url().endsWith('/quote')) posts.push(r.url())})
  await page.goto('/image?model=muse-image-2.0')
  await page.locator('#prompt').fill('Evening light')
  const model=page.getByRole('button',{name:/^Model: /})
  for(const choice of ['Fastest','Cheapest','Auto']){
    await model.click()
    await expect(page.locator('.route-mode')).toHaveText(['Auto','Cheapest','Fastest'])
    await page.getByRole('button',{name:choice+' model',exact:true}).click()
    await expect(model).toHaveAccessibleName('Model: '+choice)
    await expect(page.locator('#prompt')).toHaveValue('Evening light')
    await expect(page.locator('.creation-dock .generate')).not.toContainText('Set up Muse')
  }
  await expect(page.locator('.creation-dock .generate')).toContainText('Free demo')
  await model.click()
  await page.locator('.model-option').filter({hasText:'Muse Image 2.0'}).click()
  await expect(page.locator('.creation-dock .generate')).toContainText(viaToAPIs && process.env.ESQUISSE_TEST_WALLET==='local'?'Sign in':'Set up Muse')
  await expect(page.locator('#prompt')).toHaveValue('Evening light')
  expect(posts).toEqual([])
})

test('signed-in Cheapest and Fastest can preview the Muse rate without submitting', async ({page,baseURL})=>{
  const signup=await page.request.post('/api/auth/sign-up/email',{headers:{Origin:baseURL!},
    data:{name:'Routing test',email:randomUUID()+'@example.test',password:'test-routing-password'}})
  expect(signup.ok()).toBe(true)
  await page.goto('/image')
  const posts:string[]=[]
  page.on('request',r=>{if(r.method()==='POST' && r.url().endsWith('/generations')) posts.push(r.url())})
  await page.locator('#prompt').fill('Light in the mountains')
  for(const mode of ['Cheapest','Fastest']){
    await page.getByRole('button',{name:/^Model: /}).click()
    await page.getByRole('button',{name:mode+' model',exact:true}).click()
    const route=page.locator('.creation-dock .route-price')
    await expect(route).toContainText(viaToAPIs?'$0.0048':'$0.01')
    await route.click()
    const preview=page.getByRole('dialog',{name:'Generation preview'})
    await expect(preview).toContainText('Muse Image 2.0')
    await expect(preview).toContainText(museSupplier)
    if(mode==='Fastest') await expect(preview).toContainText('No timing data')
    await preview.getByRole('button',{name:'Close preview'}).click()
    await page.locator('.creation-dock .route-generate').click()
    await expect(page.locator('.route-notice')).toContainText('No charge')
  }
  expect(posts).toEqual([])
})
