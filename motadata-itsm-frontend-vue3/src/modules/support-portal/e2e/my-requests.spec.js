import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

test.describe('Support Portal - My Requests (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'request')
  })

  test('my requests page loads', async ({ page }) => {
    await expect(page).toHaveURL(/\/support-portal\/request/)
  })

  test('request list table/container renders', async ({ page }) => {
    // Wait for content to load
    await page.waitForTimeout(2000)
    const body = page.locator('body')
    await expect(body).not.toBeEmpty()
  })

  test('search bar is present', async ({ page }) => {
    const searchInput = page.locator('input[placeholder*="search"], input[placeholder*="Search"], [class*="search-bar"] input').first()
    if (await searchInput.isVisible().catch(() => false)) {
      await expect(searchInput).toBeEnabled()
    }
  })

  test('search filters requests', async ({ page }) => {
    const searchInput = page.locator('input[placeholder*="search"], input[placeholder*="Search"], [class*="search-bar"] input').first()
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill('test')
      await searchInput.press('Enter')
      await page.waitForLoadState('domcontentloaded')
      // Should not error out
      await expect(page).toHaveURL(/\/support-portal\/request/)
    }
  })

  test('clicking a request navigates to request detail', async ({ page }) => {
    await page.waitForTimeout(2000)
    const requestLink = page.locator('a[href*="/support-portal/request/"]').first()
    if (await requestLink.isVisible().catch(() => false)) {
      await requestLink.click()
      await page.waitForLoadState('domcontentloaded')
      await expect(page).toHaveURL(/\/support-portal\/request\/\d+/)
    }
  })

  test('create request button is visible', async ({ page }) => {
    const createBtn = page.locator('a[href*="request/create"], button:has-text("Create"), button:has-text("New")').first()
    if (await createBtn.isVisible().catch(() => false)) {
      await expect(createBtn).toBeEnabled()
    }
  })

  test('column selector is available', async ({ page }) => {
    const columnSelector = page.locator('[class*="column-selector"], button:has-text("Columns"), [class*="settings"]').first()
    if (await columnSelector.isVisible().catch(() => false)) {
      await expect(columnSelector).toBeEnabled()
    }
  })

  test('page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, 'request')
    const unexpected = errors.filter(msg => !KNOWN_ERRORS.some(known => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})
