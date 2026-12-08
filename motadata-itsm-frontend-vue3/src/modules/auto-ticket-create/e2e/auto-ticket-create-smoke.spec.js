import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, AUTO_TICKET_CREATE_CREATE_URL } from './auto-ticket-create.fixture'

/**
 * SMOKE — Dev Owned
 * URLs:
 *   /admin/auto-ticket-create          → list page (Incident Scheduler)
 *   /admin/auto-ticket-create/create   → create form
 */
test.describe('Auto Ticket Create — Smoke (Authenticated)', () => {
  // ── List page ─────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/auto-ticket-create/)
  })

  test('list page renders real content (not blank)', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('h4').filter({ hasText: /Incident Schedules/i }).first()
    await expect(heading).toBeVisible()
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Create page ───────────────────────────────────────────────────────────

  test('create page loads without error', async ({ page }) => {
    await page.goto(AUTO_TICKET_CREATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const url = page.url()
    expect(url).not.toContain('/500')
    expect(url).not.toContain('/error')
  })

  // ── Browser Refresh / SPA Resilience ──────────────────────────────────────

  test('refreshing list page stays on route with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/auto-ticket-create/)
    const heading = page.locator('h4').filter({ hasText: /Incident Schedules/i }).first()
    await expect(heading).toBeVisible()
  })

  test('refreshing create page stays on route', async ({ page }) => {
    await page.goto(AUTO_TICKET_CREATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const url = page.url()
    expect(url).toMatch(/auto-ticket-create/)
  })

  test('navigating back to list after visiting create works', async ({ page }) => {
    await page.goto(AUTO_TICKET_CREATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/auto-ticket-create/)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create incident schedule → fill all fields → Save → appears in list
// QA: Edit incident schedule → update fields → verify updated in list
// QA: Delete incident schedule → confirm dialog → removed from list
// QA: Enable/disable toggle → state persists on reload
