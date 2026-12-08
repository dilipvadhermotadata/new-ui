import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './my-team.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Route /my-team loads, content renders, no JS errors, browser refresh resilient.
 */
test.describe('My Team — Smoke (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('list page loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/my-team\/?/)
  })

  test('list page #app renders real content', async ({ page }) => {
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

test.describe('My Team — Browser refresh (Authenticated)', () => {
  test('refreshing stays on /my-team with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/my-team\/?/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Authenticated non-manager cannot see "Delegate Approval" actions
// QA: Role-based visibility of Mark Leave icon
