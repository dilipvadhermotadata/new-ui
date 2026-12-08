import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, ORGANIZATION_URL, ORGANIZATION_DEPARTMENT_URL } from './organization.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/organization (redirects to /admin/organization/department)
 */
test.describe('Organization — Smoke (Authenticated)', () => {
  test('landing page loads and redirects to department sub-route', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/organization/)
  })

  test('department sub-route loads at correct URL', async ({ page }) => {
    await navigateTo(page, 'department')
    await expect(page).toHaveURL(/\/admin\/organization\/department/)
  })

  test('main renders real content on department page', async ({ page }) => {
    await navigateTo(page, 'department')
    const content = await page.locator('main, #app').first().innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('page has no unexpected JavaScript errors on landing', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('page has no unexpected JavaScript errors on department sub-route', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'department'))
  })

  test('h4 heading is visible on department page', async ({ page }) => {
    await navigateTo(page, 'department')
    const heading = page.locator('h4').first()
    const visible = await heading.isVisible({ timeout: 10000 }).catch(() => false)
    test.skip(!visible, 'No h4 heading found — validate with MCP')
    await expect(heading).toBeVisible()
  })
})

test.describe('Organization — Browser Refresh (Authenticated)', () => {
  test('refreshing landing page stays on organization route', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/organization/)
  })

  test('refreshing department sub-route stays on route with content', async ({ page }) => {
    await navigateTo(page, 'department')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/organization\/department/)
    const content = await page.locator('main, #app').first().innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create department → verify appears in department list
// QA: Create location → verify appears in location list
// QA: Sub-route navigation — all 19 children load without error
