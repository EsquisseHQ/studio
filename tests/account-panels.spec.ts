import { expect,test } from '@playwright/test'
import { DatabaseSync } from 'node:sqlite'
import { accountUsage } from '../lib/account-usage'

test('usage counts gallery and API receipts once, separates reservations and keeps owners isolated',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    db.exec(`
      CREATE TABLE jobs(id TEXT,receipt TEXT);
      CREATE TABLE render_owners(quote_id TEXT,user_id TEXT);
      CREATE TABLE api_requests(quote_id TEXT,owner TEXT,created_at INTEGER,cents INTEGER);
      CREATE TABLE api_credit_grants(reference TEXT,owner TEXT,created_at INTEGER,cents INTEGER);
      CREATE TABLE nano_attempts(id TEXT,state TEXT);
      CREATE TABLE quotes(id TEXT,payload TEXT);
      INSERT INTO render_owners VALUES ('a','me'),('b','me'),('c','other');
      INSERT INTO jobs VALUES
        ('a','{"model":"Demo","createdAt":"2026-01-01T10:00:00.000Z","variations":[{}],"chargedCents":0}'),
        ('b','{"model":"Paid","chargedCents":24,"prompt":"private"}'),
        ('c','{"model":"Hidden","createdAt":"2026-01-01T11:00:00.000Z","chargedCents":9}');
      INSERT INTO api_requests VALUES ('b','me',1767225600000,24),('d','me',1767225600010,21),('e','me',1767225600020,21);
      INSERT INTO nano_attempts VALUES ('b','done'),('d','pending'),('e','failed');
      INSERT INTO quotes VALUES ('b','{}'),('d','{"modelId":"paid"}'),('e','{"modelId":"paid"}');
      INSERT INTO api_credit_grants VALUES ('g','me',1767225600030,100),('h','other',1767225600031,101),('i','me',1767312000000,99);
    `)
    const entries=accountUsage(db,'me',Date.parse('2026-01-01'),Date.parse('2026-01-02'))
    expect(entries.map(e=>[e.action,e.cents,e.generations])).toEqual([
      ['generated',0,2],['granted',100,0],['failed',0,0],['reserved',21,0],['spent',24,1]
    ])
    expect(JSON.stringify(entries)).not.toContain('private')
  } finally {db.close()}
})

test('an older session can see this device but must sign in again for the others',async({page})=>{
  await page.route('**/api/**',route=>{
    const path=new URL(route.request().url()).pathname
    if(path==='/api/auth/get-session')return route.fulfill({json:{
      user:{id:'preview',name:'Preview',email:'preview@example.test'},
      session:{id:'here',userId:'preview',expiresAt:'2099-01-01T00:00:00Z',updatedAt:new Date().toISOString(),userAgent:'Windows Chrome/158.0'}
    }})
    if(path==='/api/auth/list-sessions')return route.fulfill({status:403,json:{code:'SESSION_NOT_FRESH',message:'Sign in again'}})
    if(path==='/api/account/keys')return route.fulfill({json:{keys:[]}})
    return route.fulfill({json:{google:false}})
  })
  await page.goto('/me/settings?view=sessions')
  await expect(page.getByText('This device',{exact:true})).toBeVisible()
  await expect(page.getByLabel('Also revoke the current session')).toBeDisabled()
  await page.getByRole('button',{name:'Sign in again'}).click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('period menu uses the same inclusive UTC dates as the report across New Year',async({page})=>{
  await page.clock.setFixedTime(new Date('2027-01-03T00:05:00Z'))
  await page.route('**/api/**',route=>{
    const path=new URL(route.request().url()).pathname
    if(path==='/api/auth/get-session')return route.fulfill({json:{
      user:{id:'dates',name:'Creator',email:'dates@example.test'},
      session:{id:'dates',userId:'dates',expiresAt:'2099-01-01T00:00:00Z'}
    }})
    return route.fulfill({json:{entries:[],balance:0}})
  })
  await page.goto('/me/settings?view=usage')
  const period=page.getByRole('button',{name:/^Period ·/})
  await period.click()
  const menu=page.getByRole('menu',{name:'Period'})
  await expect(menu.getByRole('menuitemradio',{checked:true})).toContainText(/Last 7 days.*Dec 28, 2026.*Jan 3, 2027/)
  await expect(menu.getByRole('menuitemradio')).toHaveCount(7)
  await page.keyboard.press('Escape')
  await expect(period).toBeFocused()
  await period.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  const request=page.waitForRequest(req=>req.url().includes('/api/account/usage?')&&req.url().includes('part=history'))
  await page.keyboard.press('Enter')
  const query=new URL((await request).url()).searchParams
  expect([query.get('start'),query.get('end')]).toEqual(['2026-12-05','2027-01-03'])
  await expect(period).toHaveText('Last 30 days')
  await period.click()
  await page.getByRole('heading',{name:'Usage history',level:1}).click()
  await expect(menu).toBeHidden()
})

for(const width of [1440,320]){
  test('sessions and usage at '+width+'px',async({page},testInfo)=>{
    await page.setViewportSize({width,height:960})
    const writes:string[]=[]
    const user={id:'preview',name:'Preview',email:'preview@example.test'}
    const session={id:'current',userId:user.id,expiresAt:'2099-01-01T00:00:00Z',updatedAt:new Date().toISOString(),
      userAgent:'Windows Chrome/158.0',ipAddress:'2001:db8:0:1:2:3:4:5'}
    const entries=Array.from({length:28},(_,i)=>({date:Date.now()-i*60000,model:i===0?'Demo':'Nano Banana Pro',
      action:i===0?'generated':'spent',generations:1,cents:i===0?0:10}))
    await page.route('**/api/**',route=>{
      const request=route.request()
      const path=new URL(request.url()).pathname
      if(request.method()!=='GET'){
        writes.push(path)
        return route.fulfill({json:{status:true}})
      }
      switch(path) {
        case '/api/auth/get-session':return route.fulfill({json:{user,session}})
        case '/api/auth/list-sessions':return route.fulfill({json:[session,{...session,id:'old',token:'fake',userAgent:'Android Chrome/120.0',ipAddress:'192.0.2.1'}]})
        case '/api/account/keys':return route.fulfill({json:{keys:[{id:'one',label:'My tool',created_at:session.updatedAt},{id:'two',label:'Expired key',expires_on:'2019-01-01'}]}})
        case '/api/account/usage':return route.fulfill({json:{entries,balance:210}})
        default:return route.fulfill({status:404,json:{}})
      }
    })
    await page.goto('/me/settings?view=sessions')
    await expect(page.getByText('This device',{exact:true})).toBeVisible()
    await expect(page.getByText('Chrome 158')).toBeVisible()
    await expect(page.getByText('My tool')).toBeVisible()
    await expect(page.getByText('Expired key')).toHaveCount(0)
    const fits=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    await fits()
    await page.screenshot({path:testInfo.outputPath('sessions.png'),fullPage:true})
    await page.getByRole('button',{name:'Dismiss'}).click()
    await page.getByLabel('Also revoke the current session').check()
    page.once('dialog',dialog=>dialog.dismiss())
    await page.getByRole('region',{name:'Revoke all devices'}).getByRole('button').click()
    expect(writes).toEqual([])
    await page.getByLabel('Also revoke the current session').uncheck()
    page.once('dialog',dialog=>dialog.accept())
    await page.getByRole('region',{name:'Revoke all devices'}).getByRole('button').click()
    await expect.poll(()=>writes).toEqual(['/api/auth/revoke-other-sessions'])
    const active=page.getByRole('region',{name:'Active sessions'})
    page.once('dialog',dialog=>dialog.accept())
    await active.getByRole('row').filter({hasText:'Android'}).getByRole('button').click()
    await expect.poll(()=>writes.at(-1)).toBe('/api/auth/revoke-session')
    page.once('dialog',dialog=>dialog.accept())
    await page.getByRole('region',{name:'Connected apps'}).getByRole('button',{name:'Revoke all'}).click()
    await expect(page.getByText('No active API keys.')).toBeVisible()
    expect(writes.at(-1)).toBe('/api/account/keys')
    await page.getByRole('link',{name:'Usage',exact:true}).click()
    await expect(page.getByText('$2.70',{exact:true})).toBeVisible()
    await expect(page.getByText('Page 1 of 2')).toBeVisible()
    await fits()
    await page.screenshot({path:testInfo.outputPath('usage.png'),fullPage:true})
    await page.getByRole('button',{name:'Next page'}).click()
    await expect(page.getByText('Page 2 of 2')).toBeVisible()
    await page.locator('summary').filter({hasText:'All features'}).click()
    await page.getByRole('searchbox').fill('dem')
    await page.getByRole('checkbox',{name:'Demo'}).check()
    await page.keyboard.press('Escape')
    await expect(page.getByText('Page 1 of 1')).toBeVisible()
    await page.locator('summary').filter({hasText:'All actions'}).click()
    await page.getByRole('checkbox',{name:'Spent'}).check()
    await page.keyboard.press('Escape')
    await expect(page.getByText('No matches',{exact:true})).toBeVisible()
    await page.getByRole('button',{name:/^Period ·/}).click()
    await page.getByRole('menuitemradio',{name:/^Last 30 days/}).click()
    await expect(page.getByText('Page 1 of 2')).toBeVisible()
    await page.getByRole('button',{name:/^Period ·/}).click()
    await page.getByRole('menuitemradio',{name:/^Custom/}).click()
    await page.getByLabel('End',{exact:true}).fill('2000-01-01')
    await expect(page.getByRole('alert').filter({hasText:'Choose a valid date range'})).toBeVisible()
    await fits()
    await page.goto('/me/settings')
    await page.getByRole('button',{name:/^Application language/}).click()
    await page.getByRole('menuitemradio',{name:'Français'}).click()
    await page.getByRole('link',{name:'Utilisation',exact:true}).click()
    await expect(page.getByText('Modèles utilisés')).toBeVisible()
    await fits()
    await page.getByRole('link',{name:'Toutes les sessions'}).click()
    await expect(page.getByText('Cet appareil',{exact:true})).toBeVisible()
    await fits()
  })
}
