import { test, expect } from '@playwright/test'
import {
  navigateToSecurity,
  openUserSessionsTab,
  userSessionsTab,
  SESSION_COLUMNS,
  assertNoJsErrors,
} from './user-sessions.fixture'

/**
 * USER SESSIONS — TAB / ACTIVE-SESSIONS TABLE (Dev Owned)
 * Happy Path + API Integration + Navigation.
 *
 * Clicking the "User Sessions" tab on the Security page renders the read-only
 * active-technician-sessions table (Name / Email / Logon Name / Login Date /
 * Login IP Address / Login Platform / Actions+terminate), fed by
 * GET /technician/active/list. The authenticated test user is itself an active
 * session, so at least one row is always present.
 */
test.describe('User Sessions — Tab (Authenticated)', () => {
  test('clicking the tab renders the User Sessions panel', async ({ page }) => {
    await navigateToSecurity(page)
    await openUserSessionsTab(page)
    const panel = page.getByRole('tabpanel', { name: /User Sessions/i })
    await expect(panel).toBeVisible()
    await expect(panel).toContainText(/User Sessions/i)
  })

  test('opening the tab fires the active-sessions API and it returns 200', async ({ page }) => {
    await navigateToSecurity(page)
    const resp = await openUserSessionsTab(page)
    expect(resp, 'active-sessions GET /technician/active/list did not fire').not.toBeNull()
    expect(resp.status()).toBe(200)
  })

  test('the sessions table renders every expected column', async ({ page }) => {
    await navigateToSecurity(page)
    await openUserSessionsTab(page)
    const panel = page.getByRole('tabpanel', { name: /User Sessions/i })
    for (const col of SESSION_COLUMNS) {
      await expect(panel).toContainText(col)
    }
  })

  test('at least one active session renders with a terminate action', async ({ page }) => {
    await navigateToSecurity(page)
    await openUserSessionsTab(page)
    const panel = page.getByRole('tabpanel', { name: /User Sessions/i })
    const rows = panel.locator('table tbody tr')
    // The logged-in test user is itself an active session → at least one row.
    expect(await rows.count()).toBeGreaterThan(0)
    // Each session row exposes a terminate (ban-icon) action button.
    await expect(rows.first().locator('button').first()).toBeVisible()
  })

  test('selecting the tab marks it active (and deselects the default tab)', async ({ page }) => {
    await navigateToSecurity(page)
    // Default tab is Configuration Audit.
    await expect(page.getByRole('tab', { name: /Configuration Audit/i })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await userSessionsTab(page).click()
    await expect(page.getByRole('tab', { name: /^User Sessions$/ })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await expect(page.getByRole('tab', { name: /Configuration Audit/i })).toHaveAttribute(
      'aria-selected',
      'false'
    )
  })

  test('opening the User Sessions tab produces no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateToSecurity(page)
      await openUserSessionsTab(page)
    })
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Terminate a session → confirm dialog → session ended + row removed
// QA: Terminate disabled for mobile-app sessions (Android / iOS)
// QA: Download (PDF/Excel) → file produced with the session columns
// QA: Multi-session dedup by sessionId shows one row per session
// QA: Row values (IP, platform, login date) match the backend session record
