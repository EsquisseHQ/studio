import {test,expect} from '@playwright/test'

const surfaces = [
  ['/image','#prompt'], ['/video','#vc-prompt'], ['/audio','#music-prompt'],
  ['/models/playground','.pg-composer textarea'], ['/agent','.pg-composer textarea'],
  ['/models/playground?mode=battle','.pg-composer textarea'],
  ['/audio?mode=speech'], ['/audio?mode=voice'], ['/audio?mode=sfx'], ['/audio?mode=translate'],
  ['/video?mode=motion'], ['/video/effects'], ['/image/edit'],
] as const

for(const [path,input] of surfaces) test('Provider preview stays local on '+path, async ({page})=>{
  const errors:string[]=[]
  page.on('pageerror',err=>errors.push(err.message))
  const calls:string[]=[]
  await page.route('**/api/**',route=>{
    const request=route.request()
    if(request.method()==='POST' && !request.url().endsWith('/quote')){
      calls.push(request.url())
      return route.abort()
    }
    return route.continue()
  })
  await page.setViewportSize({width:1060,height:840})
  await page.goto(path)
  if(path==='/image/edit')await page.getByRole('button',{name:'Try a sample'}).click()
  const trigger=page.getByRole('button',{name:/^Provider:/})
  const dialog=page.getByRole('dialog',{name:'Choose provider'})
  const action=page.getByRole('button',{name:'Simulate BYOK'})
  const draft='A silver car in the sunset'
  if(input)await page.locator(input).fill(draft)
  await expect(trigger).toHaveAccessibleName(path.includes('battle')?'Provider: OpenRouter':'Provider: Esquisse')
  for(const width of [1060,375]){
    await page.setViewportSize({width,height:810})
    await trigger.click()
    await expect(dialog).toBeInViewport({ratio:1})
    await expect(dialog).toContainText('12.5%')
    await expect(dialog.getByRole('link',{name:'Manage providers'})).toHaveAttribute('href','/more/api?view=providers')
    await dialog.getByRole('button',{name:/BYOK/}).click()
    await expect(action).toBeVisible()
    if(input?.includes('composer'))await page.locator(input).press('Enter')
    await action.click()
    await expect(dialog).toContainText('Simulated · No charge')
    await expect(dialog).toContainText('Sample balances')
    await expect(dialog).toBeInViewport({ratio:1})
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await trigger.click()
    await dialog.getByRole('button',{name:/Studio default|Direct connection/}).click()
    await expect(action).toHaveCount(0)
    if(input)await expect(page.locator(input)).toHaveValue(draft)
  }
  expect(calls).toEqual([])
  expect(errors).toEqual([])
})

test('BYOK separates the two sample balances when a video batch changes',async({page})=>{
  await page.goto('/video')
  await page.getByRole('button',{name:'Provider: Esquisse'}).click()
  await page.getByRole('button',{name:/WaveSpeed.*BYOK/}).click()
  const action=page.getByRole('button',{name:'Simulate BYOK'})
  await expect(action).toContainText('$0.90')
  await page.getByRole('button',{name:'More generations'}).click()
  await expect(action).toContainText('$1.80')
  await action.click()
  const dialog=page.getByRole('dialog',{name:'Choose provider'})
  await expect(dialog).toContainText('$150.00 → $148.40')
  await expect(dialog).toContainText('$50.00 → $49.80')
})
