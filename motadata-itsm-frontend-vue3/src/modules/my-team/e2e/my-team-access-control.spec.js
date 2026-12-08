import { test, expect } from '@playwright/test'
import { navigateTo } from './my-team.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * /my-team requires authentication — authenticated user can reach it.
 */

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Non-manager role cannot see Delegate Approval buttons
// QA: Technician without subordinates sees empty team list

test.describe('My Team — Access Control (Authenticated)', () => {
  test('authenticated user can access my-team', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/my-team/)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main')
    await expect(main).toBeVisible()
  })
})
