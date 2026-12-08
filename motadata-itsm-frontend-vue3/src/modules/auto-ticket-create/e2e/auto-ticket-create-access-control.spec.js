import { test, expect } from '@playwright/test'
import { AUTO_TICKET_CREATE_URL, AUTO_TICKET_CREATE_CREATE_URL } from './auto-ticket-create.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Unauthenticated access to admin routes must redirect to /login.
 * These tests run WITHOUT storageState (guest project).
 */
test.describe('Auto Ticket Create — Access Control (Guest)', () => {
  test('unauthenticated: /admin/auto-ticket-create redirects to login', async ({ page }) => {
    await page.goto(AUTO_TICKET_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated: create page redirects to login', async ({ page }) => {
    await page.goto(AUTO_TICKET_CREATE_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated: no incident scheduler content is shown', async ({ page }) => {
    await page.goto(AUTO_TICKET_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)
    const heading = page.locator('h4').filter({ hasText: /Incident Scheduler/i })
    await expect(heading).not.toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: User without auto-ticket-create permission → menu item not visible
// QA: Read-only user → Create button hidden, edit action disabled
