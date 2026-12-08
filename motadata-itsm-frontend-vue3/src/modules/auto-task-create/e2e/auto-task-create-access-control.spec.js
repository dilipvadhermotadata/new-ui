import { test, expect } from '@playwright/test'
import { AUTO_TASK_CREATE_URL, AUTO_TASK_CREATE_CREATE_URL } from './auto-task-create.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Unauthenticated access to admin routes must redirect to /login.
 * These tests run WITHOUT storageState (guest project).
 */
test.describe('Auto Task Create — Access Control (Guest)', () => {
  test('unauthenticated: /admin/auto-task-create redirects to login', async ({ page }) => {
    await page.goto(AUTO_TASK_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated: create page redirects to login', async ({ page }) => {
    await page.goto(AUTO_TASK_CREATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated: no task schedule content is shown', async ({ page }) => {
    await page.goto(AUTO_TASK_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)
    const heading = page.locator('h4').filter({ hasText: /Task Schedule/i })
    await expect(heading).not.toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: User without auto-task-create permission → menu item not visible
// QA: Read-only user → Create button hidden, edit action disabled
