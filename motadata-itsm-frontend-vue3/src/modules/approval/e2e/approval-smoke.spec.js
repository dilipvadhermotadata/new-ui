import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, APPROVAL_CREATE_URL } from './approval.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/approval-workflow/
 * MCP-confirmed: uses main h4 wait (admin pages render into <main>)
 */
test.describe('Approval Workflow — Smoke (Authenticated)', () => {
  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/approval-workflow\/?$/)
  })

  test('list page main renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('main').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('create page loads at correct URL', async ({ page }) => {
    await page.goto(APPROVAL_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main h4, main h3, [class*="page-header"]', { timeout: 20000 })
    await expect(page).toHaveURL(/\/admin\/approval-workflow\/create/)
  })

  test('create page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(APPROVAL_CREATE_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('main h4, main h3, [class*="page-header"]', { timeout: 20000 })
    })
  })
})

test.describe('Approval Workflow — Browser refresh (Authenticated)', () => {
  test('refreshing list page stays on route with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/approval-workflow\/?$/)
    const content = await page.locator('main').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing create page stays on route', async ({ page }) => {
    await page.goto(APPROVAL_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main h4, main h3, [class*="page-header"]', { timeout: 20000 })
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/approval-workflow\/create/)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Full approval workflow create → workflow appears in list
// QA: Workflow triggers on matching ticket → approval request created
