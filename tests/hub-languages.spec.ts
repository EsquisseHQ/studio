import { expect,test } from '@playwright/test'
import { codeType,guides,guideUrl,home,topics } from '../app/creator-hub/guides'
import { readFileSync } from 'node:fs'
import { type Catalog,localize,hubLanguages } from '../app/creator-hub/localize'
import { search } from '../app/creator-hub/search'
import labels from '../app/creator-hub/locales/labels.json'

function catalogFor(language:string):Catalog {
  return language==='en'?{}:JSON.parse(readFileSync('app/creator-hub/locales/'+language+'.json','utf8'))
}

for(const language of ['en',...hubLanguages] as const){
  test('Creator Hub in '+language,async({page,request})=>{
    const catalog=catalogFor(language)
    const hub=localize(language,catalog)
    const {t}=hub
    expect(hub.articles.length).toBe(50)
    expect(Object.keys(hub.categories)).toHaveLength(12)
    if(language!=='en'){
      expect(Object.keys(catalog).sort()).toEqual(guides.map(g=>g.slug).sort())
      for(const key of Object.keys(labels)){
        expect(t(key).trim()).toBeTruthy()
        expect(t(key).match(/\{\w+\}/g)).toEqual(key.match(/\{\w+\}/g))
      }
      for(const [id,[name,description]] of Object.entries(topics)){
        expect(hub.categories[id as keyof typeof topics][0]).toBe(t(name))
        expect(t(description)).not.toBe(description)
      }
      for(const source of guides){
        const translated=hub.bySlug.get(source.slug)!
        expect(translated.action[1]).toBe(source.action[1])
        expect(translated.title).not.toBe(source.title)
        expect(translated.summary.trim()).toBeTruthy()
        expect(translated.sections.length).toBe(source.sections.length)
        for(const [i,[heading,body,example]] of translated.sections.entries()){
          expect(heading.trim()&&body.trim()).toBeTruthy()
          const original=source.sections[i][2]
          if(original&&codeType(original))expect(example).toBe(original)
          else if(original)expect(example?.trim()).toBeTruthy()
        }
      }
    }
    const example=hub.bySlug.get('first-generation')!
    expect(search(example.title,hub)[0]?.slug).toBe(example.slug)
    const md=await request.get(guideUrl(example)+'/markdown?lang='+language)
    expect(md.headers()['content-language']).toBe(language)
    expect(await md.text()).toContain('# '+example.title)
    const list=await request.get(home+'/llms.txt?lang='+language)
    expect(await list.text()).toContain('['+example.title+']')
    await page.addInitScript(lang=>localStorage.setItem('esquisse.profile.language',lang),language)
    await page.setViewportSize({width:360,height:800})
    await page.goto('/creator-hub/customer-stories')
    await expect(page.locator('html')).toHaveAttribute('lang',language)
    await expect(page.locator('.hc h1')).toHaveText(t('Customer Stories'))
    await expect(page.locator('.hc-inner p')).toHaveText(t('No stories have been published yet.'))
    await expect(page.locator('.hc-foot')).toContainText(t('API docs'))
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    await page.locator('.hc-inner a').click()
    await expect(page.locator('.hc-grid a')).toHaveCount(12)
    await expect(page.locator('.hc-slide')).toContainText([example.title])
    const searchBox=page.locator('.hc-hero input')
    await searchBox.fill(example.title)
    await expect(page.getByRole('option').first()).toContainText(example.title)
    await searchBox.press('Enter')
    await expect(page.locator('.hc-inner h1')).toHaveText(example.title)
    await expect(page.locator('.hc-inner section').first()).toContainText(example.sections[0][1])
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  })
}

test('changing language updates an open article and falls back for unknown locales',async({page,request})=>{
  const url=guideUrl(guides[0])
  await page.goto(url)
  for(const lang of ['ja','fr','invalid']){
    await page.evaluate(value=>{
      localStorage.setItem('esquisse.profile.language',value)
      window.dispatchEvent(new Event('esquisse-language'))
    },lang)
    const resolved=lang==='fr'||lang==='ja'?lang:'en'
    const first=localize(resolved,catalogFor(resolved)).articles[0]
    await expect(page.locator('.hc-inner h1')).toHaveText(first.title)
    await expect(page.locator('html')).toHaveAttribute('lang',resolved)
  }
  expect((await request.get(url+'/markdown?lang=constructor')).headers()['content-language']).toBe('en')
})

test('UI dictionaries agree on keys and preserve interpolation',()=>{
  let keys:string[]|undefined
  for(const lang of hubLanguages){
    const dictionary:Record<string,string>=JSON.parse(readFileSync('app/translations/'+lang+'.json','utf8'))
    const actual=Object.keys(dictionary).sort()
    keys??=actual
    expect(actual).toEqual(keys)
    const tokens=(value:string)=>value.match(/\{+\w+\}+/g)?.sort().join()??''
    const invalid=actual.filter(key=>!dictionary[key].trim()||tokens(key)!==tokens(dictionary[key]))
    expect(invalid,lang).toEqual([])
  }
})

test('translated Studio controls keep identifiers and code intact',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('esquisse.profile.language','ja'))
  await page.goto('/top-up')
  await expect(page.locator('.tu-hero h1')).toHaveText('残高をチャージ')
  await expect(page.locator('.tu-grid article').first()).toContainText('Nano Banana Pro')
  await page.locator('.tu-grid .tu-buy').first().click()
  await expect(page.locator('#purchase-title')).toHaveText('購入内容の確認')
  await expect(page.getByRole('dialog')).toContainText('実際に請求されることはありません')
  await page.goto('/docs')
  const code=page.locator('.ed-code pre').first()
  await expect(code).toContainText('Authorization: Bearer $ESQUISSE_API_KEY')
  await expect(page.locator('.ed-title h1')).toHaveText('概要')
  await expect(page.locator('section#make-a-request')).toBeVisible()
  await page.goto('/image')
  const aspect=page.getByRole('button',{name:/^アスペクト比/})
  await aspect.click()
  await page.getByRole('menuitemradio',{name:'4:5',exact:true}).click()
  await expect(aspect).toHaveAccessibleName(/4:5/)
})
