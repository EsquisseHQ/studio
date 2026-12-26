import { expect, test } from '@playwright/test'
import { managedFee } from '../lib/usage-pricing'
import { defaultImageModel, sampleCost } from '../lib/studio-image-models'
import { money } from '../lib/types'

const repo='https://github.com/EsquisseAI/esquisse'
const commands=['git clone '+repo+'.git','cd esquisse','pnpm install --frozen-lockfile','pnpm dev']

test('Open source page links to public documents and demonstrates a quote locally',async({page})=>{
  const posts:string[]=[]
  page.on('request',req=>{if(req.method()==='POST')posts.push(req.url())})
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async(value:string)=>{sessionStorage.setItem('test-commands',value)}}})
  })
  await page.goto('/more/github')
  const main=page.getByRole('main')
  for(const [name,path] of [
    ['Explore the code',''],['Read the manifesto','/blob/main/MANIFESTO.md'],
    ['View roadmap','/blob/main/ROADMAP.md'],['Read the MIT license','/blob/main/LICENSE'],
    ['check the calculation','/blob/main/lib/studio-image-models.ts'],['Our business principles','/blob/main/BUSINESS_PRINCIPLES.md'],
    ['Setup guide','/blob/main/CONTRIBUTING.md#developer-setup'],
    ['Contribution guide','/blob/main/CONTRIBUTING.md'],['Issues','/issues'],['Discussions','/discussions']
  ]) await expect(main.getByRole('link',{name})).toHaveAttribute('href',repo+path)
  const resolution=main.getByRole('group',{name:'Example resolution'})
  for(const size of ['1K','4K','1K']){
    const option=resolution.getByRole('button',{name:size})
    await option.click()
    await expect(option).toHaveAttribute('aria-pressed','true')
    const cost=sampleCost(defaultImageModel.id,size)
    await expect(main.locator('dd')).toHaveText([money(cost,'USD'),money(managedFee(cost),'USD'),money(cost+managedFee(cost),'USD')])
  }
  await main.getByRole('button',{name:'Copy setup commands'}).click()
  await expect(main.getByRole('status')).toHaveText('Commands copied')
  expect(await page.evaluate(()=>sessionStorage.getItem('test-commands'))).toBe(commands.join('\n'))
  expect(posts).toEqual([])
})

test('Our GitHub layout keeps the content and actions readable across screen sizes',async({page},info)=>{
  await page.goto('/more/github')
  await page.evaluate(()=>document.fonts.ready)
  const main=page.getByRole('main')
  await expect(main.getByRole('heading',{level:1})).toHaveText('Esquisse is open source.')
  await main.locator('img').evaluateAll(nodes=>Promise.all(nodes.map(el=>(el as HTMLImageElement).decode())))
  for(const width of [1440,1160,1024,881,820,780,521,390,320]){
    await page.setViewportSize({width,height:840})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    expect(await main.locator('button, a, pre, article, .os-quote').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1))).toBe(true)
    if([1160,390].includes(width))await page.screenshot({path:info.outputPath('github-'+width+'.png'),fullPage:true})
  }
})
