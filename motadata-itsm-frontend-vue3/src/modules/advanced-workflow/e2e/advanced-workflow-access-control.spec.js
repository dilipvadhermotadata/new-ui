import { test, expect } from '@playwright/test'
import { ADVANCED_WORKFLOW_URL, ADVANCED_WORKFLOW_CREATE_URL } from './advanced-workflow.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Unauthenticated access to admin routes must redirect to /login.
 * These tests run WITHOUT storageState (guest project).
 */
test.describe('Advanced Workflow — Access Control (Guest)', () => {
  test('unauthenticated: /admin/workflow redirects to login', async ({ page }) => {
    await page.goto(ADVANCED_WORKFLOW_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated: create page redirects to login', async ({ page }) => {
    await page.goto(ADVANCED_WORKFLOW_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated: no workflow content is shown', async ({ page }) => {
    await page.goto(ADVANCED_WORKFLOW_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)
    const heading = page.locator('h4').filter({ hasText: /Workflow/i })
    await expect(heading).not.toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: User without workflow permission → menu item not visible
// QA: Read-only user → Create button hidden, edit action disabled
