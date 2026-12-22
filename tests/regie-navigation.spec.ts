import { expect, test } from '@playwright/test'

for (const width of [320, 1280]) test('Agentic shortcuts preserve the Régie draft at '+width, async ({page}) => {
  await page.setViewportSize({width, height:800})
  await page.goto('/agent')
  const prompt = page.getByRole('textbox', {name:'Prompt', exact:true})
  await prompt.fill('A night shoot')
  const trigger = page.getByRole('button', {name:'Agentic', exact:true})
  const menu = page.getByRole('region', {name:'Agentic menu'})
  const link = (name:string) => menu.getByRole('link',{name, exact:true})
  await trigger.press('Enter')
  await expect(menu).toBeInViewport({ratio:0.98})
  await expect(menu.getByRole('heading')).toHaveText(['Features','Models'])
  await expect(menu.getByRole('link')).toHaveText(['Régie','Skills','Plugins','Connectors','GPT','Claude Opus','Gemini'])
  await expect(link('Régie')).toHaveAttribute('href','/agent')
  await expect(menu.locator('.agent-glyph svg')).toHaveCount(3)
  await expect.poll(()=>menu.locator('.agent-glyph img').evaluateAll(imgs=>imgs.filter(img=>(img as HTMLImageElement).naturalWidth).length)).toBe(3)
  for (const name of ['Skills','Plugins','Connectors']) {
    await link(name).click()
    await expect(menu).toBeHidden()
    await expect(page).toHaveURL('/agent?view='+name.toLowerCase())
    await expect(page.getByRole('searchbox',{name:'Search '+name.toLowerCase()})).toBeVisible()
    await trigger.press('Enter')
  }
  await link('Régie').click()
  await expect(prompt).toHaveValue('A night shoot')
  for (const name of ['GPT','Claude Opus','Gemini']) {
    await trigger.press('Enter')
    const model = await link(name).getAttribute('title')
    await link(name).click()
    await expect(page.getByRole('button',{name:'Model: '+model, exact:true})).toBeVisible()
    await expect(page).toHaveURL('/agent')
    await expect(prompt).toHaveValue('A night shoot')
  }
})
