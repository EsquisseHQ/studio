import { expect, test } from '@playwright/test'

test('signed-in images belong to their creator across browser sessions', async ({ page, browser, baseURL }) => {
  const email = 'creator-' + Date.now() + '@example.test'
  const password = 'studio-test-password'
  await page.goto('/image?model=demo')
  await page.getByRole('button', {name:'Sign in', exact:true}).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', {name:'Create an account'}).click()
  await dialog.getByLabel('Display name').fill('Artist')
  await dialog.getByLabel('Email address').fill(email)
  await dialog.getByLabel('Password').fill(password)
  await dialog.getByRole('button', {name:'Create account', exact:true}).click()
  const account = page.getByRole('button', {name:'Account', exact:true})
  await expect(account).toHaveText('A')
  await page.getByLabel('Description', {exact:true}).fill('Amber glass for my account')
  await page.getByRole('button', {name:'More images'}).click()
  await page.getByRole('button', {name:/Generate 2/}).click()
  const downloads = page.getByRole('link', {name:'Download PNG'})
  await expect(downloads).toHaveCount(2)
  const urls = await downloads.evaluateAll(links => links.map(link => (link as HTMLAnchorElement).href))
  const bytes = await (await page.request.get(urls[0])).body()
  expect(bytes.subarray(1,4).toString()).toBe('PNG')
  const gallery = await (await page.request.get('/api/studio/gallery')).json()
  expect(gallery).toHaveLength(2)
  await account.click()
  await page.getByRole('button', {name:'Sign out', exact:true}).click()
  await expect(page.getByRole('button', {name:'Sign in', exact:true})).toBeVisible()
  expect((await page.request.get('/api/studio/gallery')).status()).toBe(401)
  expect((await page.request.get(urls[0])).status()).toBe(404)
  const signup = await page.request.post('/api/auth/sign-up/email', {headers:{Origin:baseURL!},
    data:{email:'another-' + email,password,name:'Second'}})
  expect(signup.ok()).toBeTruthy()
  expect(await (await page.request.get('/api/studio/gallery')).json()).toEqual([])
  for (const {id} of gallery) {
    expect((await page.request.get('/api/studio/image?id=' + id)).status()).toBe(404)
    expect((await page.request.get('/api/studio/receipt?id=' + id)).status()).toBe(404)
    expect((await page.request.post('/api/studio/status', {data:{quoteId:id}})).status()).toBe(404)
    expect((await page.request.post('/api/studio/generate', {data:{quoteId:id,prompt:'Retry'}})).status()).toBe(404)
  }
  const fresh = await browser.newContext({baseURL})
  try {
    const returning = await fresh.newPage()
    await returning.goto('/image?view=mine')
    await returning.getByRole('button', {name:'Sign in', exact:true}).click()
    const login = returning.getByRole('dialog')
    await login.getByLabel('Email address').fill(email)
    await login.getByLabel('Password').fill('wrong-password')
    await login.getByRole('button', {name:'Sign in', exact:true}).click()
    await expect(login.getByRole('alert')).toBeVisible()
    await login.getByLabel('Password').fill(password)
    await login.getByRole('button', {name:'Sign in', exact:true}).click()
    await expect(returning.getByRole('link', {name:'Download PNG'})).toHaveCount(2)
    expect((await (await fresh.request.get(urls[0])).body()).equals(bytes)).toBe(true)
  } finally { await fresh.close() }
})

test('Google sign-in starts the OAuth flow with the registered callback', async ({request, baseURL}) => {
  const response = await request.post('/api/auth/sign-in/social', {headers:{Origin:baseURL!},
    data:{provider:'google',callbackURL:'/image',disableRedirect:true}})
  expect(response.ok()).toBeTruthy()
  const redirect = new URL((await response.json()).url)
  expect(redirect.hostname).toBe('accounts.google.com')
  expect(redirect.searchParams.get('redirect_uri')).toBe(baseURL + '/api/auth/callback/google')
  expect(redirect.searchParams.get('state')).toBeTruthy()
})
