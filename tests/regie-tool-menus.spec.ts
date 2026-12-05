import { expect, test } from '@playwright/test'

// Some embedded previews support popovers without resolving their implicit CSS anchors.
test.use({launchOptions:{args:['--disable-blink-features=CSSAnchorPositioning']}})

test('composer tool menus stay attached to their controls in a split preview and on mobile', async ({page})=>{
  await page.setViewportSize({width:1066,height:890})
  await page.goto('/agent')
  const tools=page.getByRole('group',{name:'Régie tools'})
  for(const name of ['Project','Skills','Connectors']){
    const trigger=tools.getByTitle(name,{exact:true})
    const menu=tools.getByRole('dialog',{name,exact:true})
    await trigger.click()
    for(const width of [1066,390]){
      await page.setViewportSize({width,height:890})
      await expect(menu).toBeVisible()
      await expect.poll(async ()=>{
        const button=await trigger.boundingBox()
        const panel=await menu.boundingBox()
        const toolbar=await tools.boundingBox()
        if(!button || !panel || !toolbar) return false
        const target=name==='Skills'?toolbar:button
        const left=Math.max(8,Math.min(target.x,width-panel.width-8))
        return Math.abs(panel.x-left)<1 && Math.abs(panel.y-button.y-button.height-4)<1 &&
          (name!=='Skills' || Math.abs(panel.width-toolbar.width)<1)
      }).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await page.setViewportSize({width:1066,height:890})
  }
})
