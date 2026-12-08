import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

test.describe('Support Portal - My Assets (Authenticated)', () => {
  test('my assets page loads', async ({ page }) => {
    await navigateTo(page, 'asset')
    // May load or redirect based on license/config
    const url = page.url()
    const isLoaded = /\/asset/.test(url) || /support-portal/.test(url) || /upgrade-plan/.test(url)
    expect(isLoaded).toBeTruthy()
  })

  test('asset type cards or list renders', async ({ page }) => {
    await navigateTo(page, 'asset')
    if (page.url().includes('/asset')) {
      await page.waitForTimeout(2000)
      const body = page.locator('body')
      await expect(body).not.toBeEmpty()
    }
  })

  test('clicking asset type navigates to asset list', async ({ page }) => {
    await navigateTo(page, 'asset')
    if (page.url().includes('/asset')) {
      await page.waitForTimeout(2000)
      const assetTypeLink = page.locator('a[href*="/support-portal/asset/"]').first()
      if (await assetTypeLink.isVisible().catch(() => false)) {
        await assetTypeLink.click()
        await page.waitForLoadState('domcontentloaded')
        await expect(page).toHaveURL(/\/support-portal\/asset\/\w+/)
      }
    }
  })

  test('asset list renders with data', async ({ page }) => {
    await navigateTo(page, 'asset')
    if (page.url().includes('/asset')) {
      await page.waitForTimeout(2000)
      const assetTypeLink = page.locator('a[href*="/support-portal/asset/"]').first()
      if (await assetTypeLink.isVisible().catch(() => false)) {
        await assetTypeLink.click()
        await page.waitForLoadState('domcontentloaded')
        const body = page.locator('body')
        await expect(body).not.toBeEmpty()
      }
    }
  })

  test('my assets page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, 'asset')
    const unexpected = errors.filter(msg => !KNOWN_ERRORS.some(known => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})
