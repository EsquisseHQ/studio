import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import path from 'node:path'

test('the account ring tracks reservations, releases and carry-over after a top-up',async({page,baseURL})=>{
  const signup=await page.request.post('/api/auth/sign-up/email',{headers:{Origin:baseURL!,'X-Forwarded-For':'192.0.2.153'},
    data:{name:'Lou',email:randomUUID()+'@example.test',password:'test-balance-password'}})
  expect(signup.ok()).toBe(true)
  const owner=(await signup.json()).user.id
  const get=async()=>await (await page.request.get('/api/account/billing?part=balance')).json()
  expect(await get()).toEqual({balance:0,reference:0})
  const db=new DatabaseSync(path.join(process.env.ESQUISSE_TEST_DATA_DIR!,'studio.sqlite'))
  try{
    db.exec('PRAGMA busy_timeout=5000')
    const grant=db.prepare('INSERT OR IGNORE INTO api_credit_grants(reference,owner,cents) VALUES(?,?,?)')
    grant.run(randomUUID(),owner,10000)
    grant.run(randomUUID(),randomUUID(),100000)
    const reserve=(cents:number)=>{
      const id=randomUUID()
      db.prepare('INSERT INTO quotes VALUES (?,?)').run(id,'{}')
      db.prepare('INSERT INTO api_requests VALUES (?,?,?,?,?,?)').run(owner,id,id,id,cents,Date.now())
      db.prepare('INSERT INTO nano_attempts VALUES (?,?,?,?,?)').run(id,'sample',Date.now(),'pending','')
      return id
    }
    reserve(3000)
    expect(await get()).toEqual({balance:7000,reference:10000})
    await page.addInitScript(()=>localStorage.setItem('esquisse.profile.currency','USD'))
    await page.goto('/profile')
    const account=page.getByRole('button',{name:'Account',exact:true})
    const arc=account.locator('.balance-ring circle:last-child')
    await expect.poll(async()=>Number(await arc.getAttribute('stroke-dashoffset'))).toBeCloseTo(30,5)
    await account.hover()
    const menu=page.getByRole('region',{name:'Account menu'})
    await expect(menu).toBeVisible()
    const details=menu.getByRole('button',{name:'Balance details'})
    const tip=menu.getByRole('tooltip')
    await expect(tip).toBeHidden()
    await details.hover()
    await expect(tip).toContainText('After top-up $100.00')
    await page.keyboard.press('Escape')
    await expect(tip).toBeHidden()
    await expect(menu).toBeVisible()
    await menu.getByRole('link',{name:'View profile'}).hover()
    await expect(page.getByLabel('Balance',{exact:true})).toHaveText('$70.00')
    await expect(page.locator('.account-avatar .balance-ring circle:last-child')).toHaveAttribute('stroke-dashoffset',(await arc.getAttribute('stroke-dashoffset'))!)
    await expect(page.locator('.account-dots i')).toHaveAttribute('style',/scaleX\(0\.7\)/)
    await page.getByRole('main').getByRole('heading',{name:'Lou',exact:true}).hover()
    await expect(menu).toBeHidden()
    await account.click()
    await page.mouse.move(10,300)
    await expect(menu).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(account).toBeFocused()
    const ref=randomUUID()
    grant.run(ref,owner,500)
    expect(await get()).toEqual({balance:7500,reference:7500})
    await account.click()
    await expect(arc).toHaveAttribute('stroke-dashoffset','0')
    const held=reserve(7500)
    grant.run(ref,owner,500)
    expect(await get()).toEqual({balance:0,reference:7500})
    db.prepare("UPDATE nano_attempts SET state='failed' WHERE id=?").run(held)
    expect(await get()).toEqual({balance:7500,reference:7500})
  }finally{db.close()}
})

test.describe('touch account menu',()=>{
  test.use({hasTouch:true,viewport:{width:360,height:780}})
  test('tap opens and closes without a mouse hover',async({page})=>{
    await page.goto('/')
    const account=page.getByRole('button',{name:'Account',exact:true})
    await account.tap()
    const menu=page.getByRole('region',{name:'Account menu'})
    await expect(menu).toBeVisible()
    await account.tap()
    await expect(menu).toBeHidden()
    await account.press('Enter')
    await expect(menu).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
  })
})
