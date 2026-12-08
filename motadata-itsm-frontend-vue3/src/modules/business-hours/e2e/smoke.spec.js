import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, BUSINESS_HOURS_CREATE_URL } from './fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/business-hours
 */
test.describe('Business Hours — Smoke (Authenticated)', () => {
  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/business-hours\/?$/)
  })

  test('list page main renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('main').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('browser refresh on list page stays at correct URL', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/business-hours/)
  })

  test('create page loads at correct URL', async ({ page }) => {
    await page.goto(BUSINESS_HOURS_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main h4, main h3, [class*="page-header"]', { timeout: 20000 })
    await expect(page).toHaveURL(/\/admin\/business-hours\/create/)
  })

  test('create page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(BUSINESS_HOURS_CREATE_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('main h4, main h3, [class*="page-header"]', { timeout: 20000 })
    })
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create business hours schedule → appears in list
// QA: Edit hours → changes persisted on reload
// QA: Delete schedule → removed from list
