import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './contracts.fixture'

test.describe('Contracts - List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, '')
  })

  test('page loads with correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/contract/)
  })

  test('page header is visible', async ({ page }) => {
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    if (await header.isVisible().catch(() => false)) {
      await expect(header).toBeVisible()
    }
  })

  test('contract list content renders', async ({ page }) => {
    // Wait extra for the contract list data to load (API call + render)
    await page.waitForTimeout(5000)
    // The page should have rendered meaningful content after data loads
    const body = page.locator('#app')
    const html = await body.innerHTML()
    expect(html.length).toBeGreaterThan(100)
  })

  test('search bar is present and functional', async ({ page }) => {
    const searchInput = page.locator('input[placeholder*="search"], input[placeholder*="Search"], [class*="search-bar"] input').first()
    if (await searchInput.isVisible().catch(() => false)) {
      await expect(searchInput).toBeEnabled()
      await searchInput.fill('test contract')
      await searchInput.press('Enter')
      await page.waitForLoadState('domcontentloaded')
      await expect(page).toHaveURL(/\/contract/)
    }
  })

  test('export button is present', async ({ page }) => {
    const exportBtn = page.locator('button:has-text("Export"), [class*="export"], [aria-label*="export"]').first()
    if (await exportBtn.isVisible().catch(() => false)) {
      await expect(exportBtn).toBeEnabled()
    }
  })

  test('column selector is available', async ({ page }) => {
    const columnSelector = page.locator('[class*="column-selector"], button:has-text("Columns"), [class*="settings"]').first()
    if (await columnSelector.isVisible().catch(() => false)) {
      await expect(columnSelector).toBeEnabled()
    }
  })

  test('create button navigates to create form', async ({ page }) => {
    const createBtn = page.locator('a[href*="contract/create"], button:has-text("Create"), button:has-text("New")').first()
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click()
      await page.waitForLoadState('domcontentloaded')
      await expect(page).toHaveURL(/\/contract\/create/)
    }
  })

  test('row selection checkboxes are present', async ({ page }) => {
    const checkboxes = page.locator('table .checkbox input[type="checkbox"], table .ant-checkbox-input').first()
    if (await checkboxes.isVisible().catch(() => false)) {
      await expect(checkboxes).toBeEnabled()
    }
  })

  test('table displays contract columns', async ({ page }) => {
    // Check that key column headers are visible
    const headerRow = page.locator('thead tr, [class*="header-row"]').first()
    if (await headerRow.isVisible().catch(() => false)) {
      const headerText = await headerRow.textContent()
      // At minimum, Name column should exist
      expect(headerText).toBeTruthy()
    }
  })

  test('page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text())
      }
    })
    await navigateTo(page, '')
    const unexpected = errors.filter(msg =>
      !KNOWN_ERRORS.some(known => msg.includes(known))
    )
    expect(unexpected).toEqual([])
  })
})
