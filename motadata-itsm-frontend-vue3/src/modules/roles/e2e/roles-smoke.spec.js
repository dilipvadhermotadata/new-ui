import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, ROLES_URL, ROLES_CREATE_URL } from './roles.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/roles
 */
test.describe('Roles — Smoke (Authenticated)', () => {
  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/roles\/?$/)
  })

  test('list page main renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('create page loads at correct URL', async ({ page }) => {
    await page.goto(ROLES_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/roles\/create/)
  })

  test('create page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(ROLES_CREATE_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
    })
  })
})

test.describe('Roles — Browser Refresh (Authenticated)', () => {
  test('refreshing list page stays on route with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/roles\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing create page stays on route', async ({ page }) => {
    await page.goto(ROLES_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/roles\/create/)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Full role create → role appears in list
// QA: Assign role to user → permissions apply correctly
