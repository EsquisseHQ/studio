import {test,expect} from '@playwright/test'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {initializeOperations,updateOperations} from '../lib/operations'

test('operator journal validates amounts and ignores duplicate submissions',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    initializeOperations(db)
    const form=new FormData()
    form.set('action','expense')
    form.set('id',randomUUID())
    form.set('label','Storage')
    for(const amount of ['0','-1','1.009','Infinity']){
      form.set('amount',amount)
      expect(updateOperations(db,form)).toBeFalsy()
    }
    form.set('amount','3,25')
    expect(updateOperations(db,form)).toBeTruthy()
    expect(updateOperations(db,form)).toBeTruthy()
    expect(db.prepare('SELECT sum(expense_micros) AS amount FROM operator_entries').get()?.amount).toBe(3250000)
  } finally {db.close()}
})

test('private ERP persists tasks and expenses, with no overflow on mobile',async({page,baseURL})=>{
  const dir=process.env.ESQUISSE_TEST_DATA_DIR!
  test.skip(path.dirname(dir)!==tmpdir() || !path.basename(dir).startsWith('esquisse-test-'),'Requires the isolated test database')
  const email=randomUUID()+'@example.test'
  const response=await page.request.post('/api/auth/sign-up/email',{headers:{Origin:baseURL!},
    data:{email,password:'fixture-only-123',name:'Test operator'}})
  expect(response.ok()).toBeTruthy()
  const id=(await response.json()).user.id
  // Only the fresh fixture is assigned the local test operator ID.
  const accounts=new DatabaseSync(path.join(dir,'accounts.sqlite'))
  try {
    accounts.exec('BEGIN IMMEDIATE; PRAGMA defer_foreign_keys=ON')
    for(const [table,column] of [['user','id'],['session','userId'],['account','userId']])
      accounts.prepare('UPDATE '+table+' SET '+column+'=? WHERE '+column+'=?').run('local-test-admin',id)
    accounts.exec('COMMIT')
  } finally {accounts.close()}
  await page.goto('/admin')
  await expect(page.getByRole('heading',{name:'Vue d’ensemble'})).toBeVisible()
  await expect(page.locator('body')).not.toContainText(email)
  await page.getByRole('button',{name:'Nouvelle tâche'}).click()
  await page.getByLabel('Tâche',{exact:true}).fill('Préparer la bêta')
  await page.getByRole('button',{name:'Enregistrer'}).click()
  await expect(page.getByText('Préparer la bêta')).toBeVisible()
  await page.getByRole('button',{name:'Terminer'}).click()
  await expect(page.getByRole('button',{name:'Rouvrir'})).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button',{name:'Rouvrir'})).toBeVisible()
  await page.getByRole('link',{name:'Finances',exact:true}).click()
  await page.getByRole('button',{name:'Dépense'}).click()
  await page.getByLabel('Libellé').fill('Stockage test')
  await page.getByLabel('Montant en USD').fill('3,25')
  await page.getByRole('button',{name:'Enregistrer'}).click()
  await expect(page.getByText('-3,25 $')).toBeVisible()
  await page.getByRole('button',{name:'Annuler',exact:true}).click()
  await expect(page.getByRole('button',{name:'Rétablir'})).toBeVisible()
  await expect(page.getByText('-3,25 $')).toHaveCount(0)
  for(const width of [320,580,1280]){
    await page.setViewportSize({width,height:900})
    for(const name of ['Comptes','Vue d’ensemble','Finances']){
      await page.getByRole('navigation').getByRole('link',{name,exact:true}).click()
      await expect(page.getByRole('heading',{name,exact:true})).toBeVisible()
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    }
  }
})
