import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, discoverApprovalId } from './my-approval.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * MCP-confirmed: /my-approval loads, URL correct, #app renders, no JS errors.
 */
test.describe('My Approvals — Smoke (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('list page loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/my-approval\/?$/)
  })

  test('list page #app renders real content', async ({ page }) => {
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('detail page loads at correct URL', async ({ page }) => {
    const id = await discoverApprovalId(page)
    test.skip(!id, 'No approvals in system')
    await navigateTo(page, id)
    await expect(page).toHaveURL(new RegExp(`/my-approval/${id}`))
  })

  test('detail page has no unexpected JavaScript errors', async ({ page }) => {
    const id = await discoverApprovalId(page)
    test.skip(!id, 'No approvals in system')
    await assertNoJsErrors(page, () => navigateTo(page, id))
  })
})

test.describe('My Approvals — Browser refresh (Authenticated)', () => {
  test('refreshing list page stays on route with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/my-approval\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing detail page stays on route', async ({ page }) => {
    const id = await discoverApprovalId(page)
    test.skip(!id, 'No approvals in system')
    await navigateTo(page, id)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/my-approval/${id}`))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Approve ticket → status changes to Approved + approval history logged
// QA: Reject ticket → status changes to Rejected
