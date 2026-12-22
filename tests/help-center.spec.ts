import { test, expect } from '@playwright/test'
import { home, guides, guideUrl, topics } from '../app/creator-hub/guides'

for (const width of [1920, 1116, 360]) {
  test('Help Center navigation and search at '+width+'px', async ({page},testInfo)=>{
    await page.setViewportSize({width,height:912})
    await page.goto(home)
    await expect(page.getByRole('heading',{name:'How can we help?'})).toBeVisible()
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:testInfo.outputPath('help.png'),caret:'initial'})
    const checkWidth=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await checkWidth()
    const rail=page.getByRole('region',{name:'Popular topics'})
    await expect(rail.getByRole('link')).toHaveCount(8)
    await expect(page.locator('.hc-grid a')).toHaveCount(Object.keys(topics).length)
    await rail.getByRole('button',{name:'Next topic'}).click()
    await expect(rail.getByRole('button',{name:'Previous topic'})).toBeEnabled()
    await page.getByRole('button',{name:'Ask AI',exact:true}).click()
    await page.getByRole('combobox',{name:'Ask AI'}).fill('Where can I see my usage?')
    await page.getByRole('button',{name:'Find answer'}).click()
    await expect(page.getByRole('region',{name:'Help results'})).toContainText('Choose a date range')
    await page.getByRole('search').getByRole('button',{name:'Search',exact:true}).click()
    const input=page.getByRole('combobox',{name:'Search help articles'})
    await input.fill('api keys')
    await expect(page.getByRole('option').first()).toContainText('create an API key')
    await input.press('ArrowDown')
    await input.press('ArrowUp')
    await input.press('Enter')
    await expect(page).toHaveURL(home+'/integrations/api-keys')
    await expect(page.getByRole('navigation',{name:'Contents'})).toBeVisible()
    await page.evaluate(()=>{
      Object.defineProperty(navigator,'clipboard',{value:{
        writeText:async(text:string)=>{document.body.dataset.clipboard=text},
      }})
    })
    await page.getByRole('button',{name:'Copy page'}).click()
    await expect(page.locator('body')).toHaveAttribute('data-clipboard',/^# How do I create an API key\?/)
    await page.getByLabel('More article formats').click()
    await expect(page.getByRole('link',{name:'View Markdown'})).toHaveAttribute('href',home+'/integrations/api-keys/markdown')
    await checkWidth()
    await page.getByRole('link',{name:'Integrations',exact:true}).click()
    await expect(page.getByRole('heading',{name:'Integrations',exact:true})).toBeVisible()
    await page.getByRole('button',{name:'Search Creator Hub'}).click()
    const dialog=page.getByRole('dialog',{name:'Search Creator Hub'})
    await dialog.getByRole('combobox').fill('facturation')
    await dialog.getByRole('option').first().click()
    await expect(page).toHaveURL(home+'/billing/read-a-receipt')
  })
}

test('Account menu opens the Help Center in a separate tab',async({page})=>{
  await page.goto('/')
  await page.getByRole('button',{name:'Account',exact:true}).click()
  const opened=page.waitForEvent('popup')
  await page.getByRole('link',{name:'Help Center',exact:true}).click()
  const hub=await opened
  await expect(hub).toHaveURL(home)
  await expect(hub.getByRole('heading',{name:'How can we help?'})).toBeVisible()
})

test('All agent links resolve to the corresponding Markdown guide',async({request})=>{
  const response=await request.get(home+'/llms.txt')
  expect(response.ok()).toBe(true)
  const index=await response.text()
  for (const guide of guides) {
    const path=guideUrl(guide)+'/markdown'
    expect(index).toContain(new URL(path,response.url()).href+')')
    const article=await request.get(path)
    expect(article.headers()['content-type']).toContain('text/markdown')
    expect(await article.text()).toContain('# '+guide.title)
  }
  expect((await request.get(home+'/billing/api-keys/markdown')).status()).toBe(404)
})

test('Creator Hub tabs open their own pages',async({page})=>{
  await page.goto(home)
  for(const name of ['Blog','Changelog','Customer Stories']){
    await page.getByRole('navigation',{name:'Creator Hub'}).getByRole('link',{name}).click()
    await expect(page.getByRole('heading',{name,level:1})).toBeVisible()
  }
})
