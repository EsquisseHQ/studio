import {test,expect} from '@playwright/test'
import {studioImageModels} from '../lib/studio-image-models'

for(const width of [1280,360])test('Image model shortcuts expand, collapse and open a model at '+width,async({page})=>{
  await page.setViewportSize({width,height:760})
  if(width===360)await page.addInitScript(()=>localStorage.setItem('esquisse.profile.language','fr'))
  await page.goto('/image/face-swap')
  const image=page.getByRole('navigation',{name:width===360?'Navigation principale':'Main navigation'}).getByRole('link',{name:'Image',exact:true})
  if(width===360)await image.press('ArrowDown')
  else await image.hover()
  const models=page.getByRole('region',{name:width===360?'Menu Image':'Image menu'}).getByRole('region',{name:width===360?'Modèles':'Models'})
  const links=models.getByRole('link')
  const more=models.getByRole('button',{name:width===360?'Plus':'More',exact:true})
  const less=models.getByRole('button',{name:width===360?'Moins':'Less',exact:true})
  await expect(links).toHaveCount(5)
  await expect(more).toHaveAttribute('aria-expanded','false')
  await more.click()
  await expect(less).toHaveAttribute('aria-expanded','true')
  await expect(links).toHaveCount(studioImageModels.length)
  expect((await links.allTextContents()).sort()).toEqual(studioImageModels.map(m=>m.name).sort())
  await less.click()
  await expect(links).toHaveCount(5)
  await more.press('Enter')
  await expect(links.nth(5)).toBeFocused()
  await models.getByRole('link',{name:'Nano Banana 2 Lite',exact:true}).click()
  await expect(page.getByRole('button',{name:width===360?'Modèle: Nano Banana 2 Lite':'Model: Nano Banana 2 Lite'})).toBeVisible()
})

test('only the two swap modes appear above the form',async({page})=>{
  await page.goto('/image/face-swap')
  const nav=page.getByRole('navigation',{name:'Image tools'})
  const origin=await page.evaluate(()=>performance.timeOrigin)
  await expect(nav.getByRole('link')).toHaveText(['Face Swap','Character Swap'])
  await nav.getByRole('link',{name:'Character Swap'}).click()
  await expect(page).toHaveURL(/\/image\/character-swap$/)
  await expect(nav.getByRole('link')).toHaveText(['Face Swap','Character Swap'])
  await expect(nav.getByRole('link',{name:'Character Swap'})).toHaveAttribute('aria-current','page')
  await page.goBack()
  await expect(nav.getByRole('link',{name:'Face Swap'})).toHaveAttribute('aria-current','page')
  expect(await page.evaluate(()=>performance.timeOrigin)).toBe(origin)
})

test('the main Image menu still opens each tool without a reload',async({page})=>{
  await page.goto('/image/character-swap')
  const nav=page.getByRole('navigation',{name:'Main navigation'})
  const origin=await page.evaluate(()=>performance.timeOrigin)
  for(const [name,path,ready] of [
    ['Inpaint','/image/edit','.ly-home .ly-primary:enabled'],
    ['Upscale','/upscale','.up-start button:enabled'],
    ['Image','/image','.creation-dock .model-trigger:enabled']
  ]){
    await nav.getByRole('link',{name:'Image',exact:true}).hover()
    const link=nav.getByRole('link',{name,exact:true})
    await link.hover()
    await link.evaluate(el=>el.addEventListener('click',()=>performance.mark('tool-click'),{once:true}))
    await link.click()
    await page.waitForFunction(selector=>document.querySelector(selector)?.getClientRects().length,ready)
    const elapsed=await page.evaluate(()=>performance.now()-performance.getEntriesByName('tool-click').at(-1)!.startTime)
    console.log(name,Math.round(elapsed),'ms')
    expect(new URL(page.url()).pathname).toBe(path)
    expect(await page.evaluate(()=>performance.timeOrigin),name).toBe(origin)
    await page.goBack()
    await expect(page).toHaveURL(/\/image\/character-swap$/)
    await expect(page.getByRole('heading',{name:'Character Swap',exact:true})).toBeVisible()
  }
})
