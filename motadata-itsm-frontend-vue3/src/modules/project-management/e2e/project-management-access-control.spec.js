import { test, expect } from '@playwright/test'
import { navigateTo, PROJECT_TYPE_URL } from './project-management.fixture'

/**
 * ACCESS CONTROL TESTS — Dev Owned
 * Admin module — all routes require login.
 * Runs under `authenticated` project: verifies authenticated user can reach
 * both admin config routes without being redirected away.
 */

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Non-admin technician cannot access /admin/project-management routes
// QA: Read-only role can view but not add/edit/delete types

test.describe('Project Management Admin — Access Control (Authenticated)', () => {
  test('authenticated user can access risk-type page', async ({ page }) => {
    await navigateTo(page, 'risk-type')
    await expect(page).toHaveURL(/\/admin\/project-management\/risk-type/)
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access project-type page', async ({ page }) => {
    await page.goto(PROJECT_TYPE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/project-management\/project-type/)
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main')
    await expect(main).toBeVisible()
  })
})
