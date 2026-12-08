import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, AUTO_TASK_CREATE_CREATE_URL } from './auto-task-create.fixture'

/**
 * SMOKE — Dev Owned
 * MCP-confirmed URLs:
 *   /admin/auto-task-create          → list page (Task Schedule)
 *   /admin/auto-task-create/create   → create form
 */
test.describe('Auto Task Create — Smoke (Authenticated)', () => {
  // ── List page ─────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/auto-task-create/)
  })

  test('list page renders real content (not blank)', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('h4').filter({ hasText: /Task Schedule/i }).first()
    await expect(heading).toBeVisible()
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Create page ───────────────────────────────────────────────────────────

  test('create page loads without error', async ({ page }) => {
    await page.goto(AUTO_TASK_CREATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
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
    await expect(page).toHaveURL(/\/admin\/auto-task-create/)
    const heading = page.locator('h4').filter({ hasText: /Task Schedule/i }).first()
    await expect(heading).toBeVisible()
  })

  test('refreshing create page stays on route', async ({ page }) => {
    await page.goto(AUTO_TASK_CREATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const url = page.url()
    expect(url).toMatch(/auto-task-create/)
  })

  test('navigating back to list after visiting create works', async ({ page }) => {
    await page.goto(AUTO_TASK_CREATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/auto-task-create/)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create task schedule → fill all fields → Save → appears in list
// QA: Edit task schedule → update name → verify updated in list
// QA: Delete task schedule → confirm dialog → removed from list
// QA: Enable/disable toggle → state persists on reload
