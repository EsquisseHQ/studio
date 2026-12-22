import {test,expect} from '@playwright/test'

for(const width of [360,960,1920]){
  test('Happy Wan layout, clip reuse and common toolbar at '+width,async({page})=>{
    await page.setViewportSize({width,height:912})
    await page.goto('/video?model=happy-wan')
    const form=page.getByRole('form',{name:'Create a video'})
    const work=page.getByRole('region',{name:'Video history'})
    const btn=(name:string)=>form.getByRole('button',{name,exact:true})
    await expect(btn('Model: Happy Wan')).toBeVisible()
    await expect(form.getByRole('group',{name:'Input mode'}).getByRole('button')).toHaveText(['References','Frames','Edit','Extend'])
    await expect(work.locator('.vc-trends button')).toHaveCount(12)
    await expect(work.getByRole('button',{name:'Community'})).toHaveAttribute('aria-pressed','true')
    if(width===1920)expect(await work.locator('.vc-trends').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(4)
    for(const action of ['Use as reference','Edit','Extend']){
      await work.getByRole('button',{name:'Preview Studio groove'}).click()
      const modal=page.getByRole('dialog',{name:'Studio groove'})
      await expect(modal.locator('video')).toHaveAttribute('src','/motion/groove.mp4')
      await modal.getByRole('button',{name:action,exact:true}).click()
      await expect(modal).toHaveCount(0)
      await expect(btn(action==='Use as reference'?'References':action)).toHaveAttribute('aria-pressed','true')
      if(action==='Use as reference')await expect(btn('Remove Studio groove.mp4')).toBeVisible()
      else await expect(form.locator('.vc-source-video')).toContainText('Studio groove.mp4')
    }
    await btn('Duration: 9s').click()
    await form.getByRole('slider',{name:'Total duration'}).press('End')
    await page.keyboard.press('Escape')
    await form.getByLabel('Prompt',{exact:true}).fill('Camera moves forward.')
    await btn('Preview draft').click()
    const card=work.getByRole('article',{name:'Video draft'})
    await expect(card).toContainText('45s')
    await expect(card).toContainText('Extend')
    const first=page.locator('main :is(.vc-toolbar,.ve-bar)>button:first-child')
    await expect(first).toHaveText('My generations')
    const left=(await first.boundingBox())!.x
    for(const tab of ['Edit Video','Motion Control','Create Video']){
      await page.getByRole('navigation',{name:'Video tools'}).getByRole('link',{name:tab,exact:true}).click()
      await expect(page.locator('.video-tabs [aria-current]')).toHaveText(tab)
      await expect(first).toHaveText('My generations')
      expect((await first.boundingBox())!.x).toBeCloseTo(left,0)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
    await expect(card).toBeVisible()
  })
}
