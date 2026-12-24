import { expect, test } from '@playwright/test'

for (const width of [1440, 320]) {
  test(`account deletion preview requires five acknowledgements at ${width}px`, async ({page}) => {
    await page.setViewportSize({width, height: 850})
    const writes: string[] = []
    await page.route('**/api/**', route => {
      const request = route.request()
      if (request.method() !== 'GET') writes.push(request.url())
      const path = new URL(request.url()).pathname
      if (path === '/api/auth/get-session') return route.fulfill({json: {
        user: {id: 'preview', name: 'Preview', email: 'preview@example.test'},
        session: {id: 'preview', userId: 'preview', expiresAt: '2099-01-01T00:00:00Z'},
      }})
      if (path === '/api/auth/list-accounts') return route.fulfill({json: []})
      return route.fulfill({status: 401, json: {}})
    })
    await page.goto('/me/settings')
    const summary = page.locator('summary').filter({hasText: 'Manage Account Deletion'})
    const button = page.getByRole('button', {name: 'Delete Account', exact: true})
    await expect(summary).toBeVisible()
    await expect(button).toBeHidden()
    await summary.click()
    const checks = page.getByRole('group', {name: /Deleting your account/}).getByRole('checkbox')
    await expect(checks).toHaveCount(5)
    for (const check of await checks.all()) {
      await expect(button).toBeDisabled()
      await check.check()
    }
    await expect(button).toBeEnabled()
    await checks.first().uncheck()
    await expect(button).toBeDisabled()
    await checks.first().check()
    await expect(page.getByText(/Preview only\./)).toBeVisible()
    await button.click()
    await expect(page.getByText(/Preview complete\./)).toBeVisible()
    await expect(button).toBeDisabled()
    await checks.first().check()
    await summary.click()
    await summary.click()
    await expect(checks.first()).not.toBeChecked()
    await page.getByRole('button',{name:/^Application language/}).click()
    await page.getByRole('menuitemradio',{name:'Français'}).click()
    await expect(page.getByRole('button', {name: 'Supprimer le compte'})).toBeDisabled()
    await expect(page.getByRole('group', {name: /En supprimant/}).getByRole('checkbox')).toHaveCount(5)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect(writes).toEqual([])
  })
}
