import { test, expect } from '@playwright/test'

for(const width of [1280,320]){
  test('language picker and settings stay in sync at '+width+'px', async({page,context},testInfo)=>{
    await page.setViewportSize({width,height:800})
    await context.route('**/api/**',route=>{
      const path=new URL(route.request().url()).pathname
      if(path==='/api/auth/get-session')return route.fulfill({json:{
        user:{id:'language',name:'Creator',email:'creator@example.test'},
        session:{id:'local',userId:'language',expiresAt:'2099-01-01T00:00:00Z'},
      }})
      if(path==='/api/auth/list-accounts')return route.fulfill({json:[]})
      return route.fulfill({status:401,json:{}})
    })
    await page.goto('/')
    await page.getByRole('button',{name:'Account',exact:true}).click()
    await expect(page.getByRole('link',{name:'Manage Account'})).toBeVisible()
    const trigger=page.locator('.account-language')
    await trigger.click()
    const list=page.getByRole('menu')
    await expect(list.getByRole('menuitemradio')).toHaveCount(8)
    await expect(list).toBeInViewport({ratio:1})
    await expect(list.getByRole('menuitemradio',{name:'English'})).toBeFocused()
    await page.screenshot({path:testInfo.outputPath('language.png')})
    await page.keyboard.press('Escape')
    await expect(trigger).toBeFocused()
    await trigger.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(trigger).toHaveText('LangueFrançais')
    await expect(page.getByRole('link',{name:'Ouvrir le studio',exact:true})).toBeVisible()
    await expect(page.locator('.quote-total dd')).toContainText('0,05')
    await expect(page.getByRole('link',{name:'Gérer le compte'})).toBeVisible()
    await page.reload()
    await page.getByRole('button',{name:'Compte',exact:true}).click()
    await trigger.click()
    await expect(list.getByRole('menuitemradio',{name:'Français'})).toHaveAttribute('aria-checked','true')
    await page.keyboard.press('Escape')
    const settings=await context.newPage()
    await settings.goto('/me/settings')
    const choice=settings.getByRole('button',{name:/^Langue de l’application/})
    await expect(choice).toHaveText('Français')
    await choice.click()
    const languages=settings.getByRole('menu')
    await expect(languages.getByRole('menuitemradio')).toHaveCount(8)
    await expect(languages).toBeInViewport({ratio:1})
    await expect(languages.getByRole('menuitemradio',{checked:true})).toHaveText('Français')
    await settings.keyboard.press('Escape')
    await expect(choice).toBeFocused()
    await choice.press('ArrowDown')
    await settings.keyboard.press('ArrowDown')
    await settings.keyboard.press('Enter')
    await expect(settings.getByRole('button',{name:/^Idioma de la aplicación/})).toHaveText('Español')
    await expect(trigger).toContainText('Español')
    await page.bringToFront()
    for(const [language,home] of [['日本語','ホーム'],['한국어','홈'],['Deutsch','Start'],['简体中文','首页'],['Português (Brasil)','Início'],['English','Home']]){
      await trigger.click()
      await list.getByRole('menuitemradio',{name:language,exact:true}).click()
      await expect(page.locator('.home-item a')).toHaveText(home)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
    await expect(settings.getByRole('button',{name:/^Application language/})).toHaveText('English')
  })
}
