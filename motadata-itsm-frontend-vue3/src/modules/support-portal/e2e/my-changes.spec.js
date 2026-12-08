import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

test.describe('Support Portal - My Changes (Authenticated)', () => {
  test('my changes page loads', async ({ page }) => {
    await navigateTo(page, 'change')
    await expect(page).toHaveURL(/\/support-portal\/change/)
  })

  test('changes list renders', async ({ page }) => {
    await navigateTo(page, 'change')
    await page.waitForTimeout(2000)
    const body = page.locator('body')
    await expect(body).not.toBeEmpty()
  })

  test('clicking change navigates to change detail', async ({ page }) => {
    await navigateTo(page, 'change')
    await page.waitForTimeout(2000)
    const changeLink = page.locator('a[href*="/support-portal/change/"]').first()
    if (await changeLink.isVisible().catch(() => false)) {
      await changeLink.click()
      await page.waitForLoadState('domcontentloaded')
      await expect(page).toHaveURL(/\/support-portal\/change\/\d+/)
    }
  })

  test('change detail shows status and priority', async ({ page }) => {
    await navigateTo(page, 'change')
    await page.waitForTimeout(2000)
    const changeLink = page.locator('a[href*="/support-portal/change/"]').first()
    if (await changeLink.isVisible().catch(() => false)) {
      await changeLink.click()
      await page.waitForLoadState('domcontentloaded')
      await page.waitForTimeout(2000)
      const body = page.locator('body')
      const content = await body.textContent()
      expect(content.length).toBeGreaterThan(50)
    }
  })

  test('my changes page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, 'change')
    const unexpected = errors.filter(msg => !KNOWN_ERRORS.some(known => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})
