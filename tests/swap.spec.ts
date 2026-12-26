import {test,expect,type Page} from '@playwright/test'

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
async function selectGrain(page:Page){
  await button(page,'Model: Esquisse Bloom').click()
  const menu=page.getByRole('dialog',{name:'Image models'})
  await expect(menu.getByText('Esquisse Demo')).toHaveCount(0)
  await expect(menu.getByText('FLUX 1.1 [pro]')).toHaveCount(0)
  await menu.getByRole('searchbox').fill('grain')
  await menu.getByRole('button',{name:/Esquisse Grain/}).click()
  await expect(button(page,'Model: Esquisse Grain')).toBeVisible()
}
async function upload(page:Page,name:string,file:string){
  await button(page,name).click()
  await page.getByLabel('Upload image').setInputFiles('public/studies/'+file+'.webp')
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

test('Face Swap opens from the old URL and keeps the right images when changing modes',async({page})=>{
  await page.setViewportSize({width:1550,height:912})
  await page.goto('/image/edit?tool=face-swap')
  await expect(page).toHaveURL(/\/image\/face-swap$/)
  await expect(button(page,'Face Swap')).toBeDisabled()
  await upload(page,'Target picture','iris')
  await upload(page,'Face','portrait')
  const target=await button(page,'Target picture').locator('img').getAttribute('src')
  await expect(page.locator('.sw-action').first()).toContainText('Free demo')
  const quote=page.waitForResponse(r=>r.url().endsWith('/api/studio/quote')&&r.request().postDataJSON().model==='esquisse-grain')
  await selectGrain(page)
  const grain=await (await quote).json()
  expect(grain.modelId).toBe('esquisse-grain')
  expect(grain.supplier).toBeUndefined()
  expect(grain.references).toHaveLength(2)
  expect(grain.format).toBe('Auto')
  expect(grain.totalCents).toBeCloseTo(8.1)
  await expect(page.locator('.sw-form .sw-action')).toContainText('Free demo')
  await expect(page.locator('.sw-action').first()).toBeDisabled()
  await page.getByRole('link',{name:'Character Swap',exact:true}).click()
  await expect(button(page,'Model: Esquisse Grain')).toBeVisible()
  await expect(button(page,'Scene').locator('img')).toHaveAttribute('src',target!)
  await expect(page.locator('.sw-pick')).toHaveText(['Character','Scene'])
  await expect(page.locator('.sw-action').first()).toContainText('Free demo')
  await page.goBack()
  await expect(button(page,'Face').locator('img')).toBeVisible()
  await button(page,'Remove Face').click()
  await expect(button(page,'Face Swap')).toBeDisabled()
  await button(page,'Face').click()
  await button(page,'Select portrait.webp').click()
  await expect(button(page,'Face').locator('img')).toBeVisible()
})

test('French character mode fits a phone',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.addInitScript(()=>localStorage.setItem('esquisse.profile.language','fr'))
  await page.goto('/image/character-swap')
  await expect(page.getByRole('heading',{name:'Échange de personnage',exact:true})).toBeVisible()
  await expect(page.locator('.sw-pick strong')).toHaveText(['Personnage','Scène'])
  await button(page,'Modèle: Esquisse Bloom').click()
  const panel=await page.getByRole('dialog',{name:"Modèles d\x27images"}).boundingBox()
  expect(panel!.x).toBeGreaterThanOrEqual(0)
  expect(panel!.x+panel!.width).toBeLessThanOrEqual(390)
  await page.keyboard.press('Escape')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

for(const character of [false,true])test('quote, consent, confirmation and result for '+(character?'character':'face'),async({page})=>{
  const names=character?['Character','Scene']:['Target picture','Face']
  let sent=0
  let submittedQuote=''
  let roles:string[]=[]
  let prompt=''
  let inputs:string[]=[]
  await page.route('**/api/studio/quote',route=>{
    const data=route.request().postDataJSON()
    roles=data.references.map((r:{name:string})=>r.name)
    return route.fulfill({json:{...data,modelId:data.model,id:data.model,totalCents:data.model==='esquisse-grain'?5.4:4.2,currency:'USD',supplier:'Mock',expiresAt:new Date(Date.now()+900000).toISOString()}})
  })
  await page.route('**/v1/images/generations',route=>{
    sent++
    const data=route.request().postDataJSON()
    submittedQuote=data.quoteId
    prompt=data.prompt
    inputs=data.images
    return route.fulfill({json:{id:'test',state:'pending',message:'Waiting'}})
  })
  await page.route('**/api/studio/status',route=>route.fulfill({json:{id:'test',model:'Mock'}}))
  await page.route('**/api/studio/image?*',route=>route.fulfill({path:'public/studies/wave.webp',contentType:'image/webp'}))
  await page.goto('/image/'+(character?'character':'face')+'-swap')
  await upload(page,names[0],'portrait')
  await upload(page,names[1],'iris')
  const action=page.locator('.sw-form .sw-action')
  await expect(action).toContainText('$0.042')
  expect(roles).toEqual(names)
  await expect(action).toBeDisabled()
  await page.getByRole('checkbox').check()
  await action.click()
  await button(page,'Cancel').click()
  expect(sent).toBe(0)
  await selectGrain(page)
  await expect(action).toContainText('$0.054')
  await action.click()
  await expect(page.getByRole('dialog')).toContainText('Mock · Esquisse Grain')
  await button(page,'Confirm $0.054').click()
  await expect(button(page,'Check status')).toBeEnabled()
  expect(submittedQuote).toBe('esquisse-grain')
  expect(prompt).toContain(character?'Scene':'Target picture')
  expect(inputs).toEqual(await page.locator('.sw-pick img').evaluateAll(imgs=>imgs.map(img=>img.getAttribute('src')!.split(',')[1])))
  if(character)await page.reload()
  await expect(button(page,'Model: Esquisse Grain')).toBeDisabled()
  await button(page,'Check status').click()
  await expect(page.getByRole('link',{name:'Download'})).toHaveAttribute('href','/api/studio/image?id=test&download=1')
  expect(sent).toBe(1)
  if(!character){
    await button(page,'Before').click()
    await expect(page.locator('.sw-preview img')).toHaveAttribute('src',/^data:image/)
    await button(page,'After').click()
    await button(page,'Edit').click()
    await expect(page).toHaveURL(/\/image\/edit\?project=/)
    await expect(button(page,'Model: Esquisse Grain')).toBeVisible()
    await button(page,'More options').click()
    await button(page,'Face Swap').click()
    await expect(button(page,'Target picture').locator('img')).toBeVisible()
    await expect(button(page,'Face Swap')).toBeDisabled()
  }
})

test('menu opens Face Swap, duplicate images and quotes with changed references are blocked',async({page})=>{
  await page.route('**/api/studio/quote',route=>{
    const data=route.request().postDataJSON()
    expect(data.images).toBeUndefined()
    return route.fulfill({json:{modelId:data.model,references:data.references.reverse(),expiresAt:new Date(Date.now()+900000).toISOString()}})
  })
  await page.goto('/')
  await page.getByRole('link',{name:'Image',exact:true}).hover()
  await page.getByRole('link',{name:'Face Swap',exact:true}).click()
  await expect(page).toHaveURL(/\/image\/face-swap$/)
  await upload(page,'Target picture','portrait')
  await button(page,'Face').click()
  await button(page,'Select portrait.webp').click()
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Choose two different images')
  await page.getByLabel('Upload image').setInputFiles('public/studies/iris.webp')
  await expect(page.locator('.sw-note')).toContainText('Invalid quote')
  await page.getByRole('checkbox').check()
  await expect(button(page,'Face Swap')).toBeDisabled()
})
