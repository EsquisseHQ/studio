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

test('each topic has practical guides and every article and destination opens',async({request})=>{
  test.setTimeout(120000)
  const actions=new Set<string>()
  expect(new Set(guides.map(guideUrl)).size).toBe(guides.length)
  for(const topic of Object.keys(topics)){
    const category=await request.get(home+'/'+topic)
    expect(category.ok(),topic).toBe(true)
    const html=await category.text()
    const articles=guides.filter(g=>g.topic===topic)
    expect(articles.length).toBeGreaterThanOrEqual(4)
    for(const g of articles){
      const path=guideUrl(g)
      expect(html).toContain('href="'+path+'"')
      const response=await request.get(path)
      expect(response.status(),path).toBe(200)
      const content=await response.text()
      expect(content).toContain('href="'+g.action[1]+'"')
      expect(g.sections.length).toBeGreaterThanOrEqual(3)
      for(const [i] of g.sections.entries())expect(content).toContain('id="section-'+i+'"')
      if(g.action[1].startsWith('/'))actions.add(g.action[1])
    }
  }
  for(const path of actions){
    const res=await request.get(path)
    expect(res.status(),path).toBe(200)
  }
})

test('French queries, editable examples and agent commands resolve to the right source',async({page,request})=>{
  await page.setViewportSize({width:320,height:780})
  await page.goto(home)
  const field=page.getByRole('combobox',{name:'Search help articles'})
  for(const [query,slug] of [
    ['recharger mon solde','current-plan'],['devise','display-currency'],['clé API','api-keys'],
    ['corbeille','restore-render'],['créer une communauté','forum-post'],['commande curl','image-request']
  ]){
    await field.fill(query)
    await expect(page.getByRole('option').first()).toHaveAttribute('href',new RegExp('/'+slug+'$'))
  }
  await field.press('Enter')
  await expect(page.locator('.hc-article pre')).toContainText('Idempotency-Key')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const md=await request.get(home+'/agents/image-request/markdown')
  expect(await md.text()).toContain('```sh\ncurl')
  await page.goto(home+'/getting-started/first-generation')
  await expect(page.locator('blockquote')).toContainText('amber glass bottle')
  await page.getByRole('link',{name:'Try Esquisse Demo'}).click()
  await expect(page).toHaveURL('/image?model=demo')
})
