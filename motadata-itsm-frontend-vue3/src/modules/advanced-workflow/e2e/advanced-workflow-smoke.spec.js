import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, ADVANCED_WORKFLOW_CREATE_URL } from './advanced-workflow.fixture'

/**
 * SMOKE — Dev Owned
 * URLs:
 *   /admin/workflow          → list page
 *   /admin/workflow/create   → create workflow (designer)
 */
test.describe('Advanced Workflow — Smoke (Authenticated)', () => {
  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/workflow/)
  })

  test('list page renders real content (not blank)', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('h4').filter({ hasText: /Workflow/i }).first()
    await expect(heading).toBeVisible()
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('create page loads without error', async ({ page }) => {
    await page.goto(ADVANCED_WORKFLOW_CREATE_URL, { waitUntil: 'domcontentloaded' })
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
    await expect(page).toHaveURL(/\/admin\/workflow/)
    const heading = page.locator('h4').filter({ hasText: /Workflow/i }).first()
    await expect(heading).toBeVisible()
  })

  test('refreshing create page stays on route', async ({ page }) => {
    await page.goto(ADVANCED_WORKFLOW_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const url = page.url()
    expect(url).toMatch(/workflow/)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create workflow → add trigger + conditions + actions → save → appears in list
// QA: Edit workflow → modify condition → verify updated
// QA: Delete workflow → confirm → removed from list
// QA: Enable/disable workflow toggle → persists on reload
// QA: Test workflow → workflow-test page shows execution result
