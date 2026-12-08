import { test, expect } from '@playwright/test'
import { navigateTo } from './my-approval.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * /my-approval requires authentication.
 */

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Approval items belong only to the logged-in approver
// QA: Non-approver role sees empty list

test.describe('My Approval — Access Control (Authenticated)', () => {
  test('authenticated user can access my-approval list', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/my-approval/)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main')
    await expect(main).toBeVisible()
  })
})
