import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverDashboardId,
} from './dashboard.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * One assertion per route: URL is correct, #app has real content (>500 chars),
 * no uncaught JS exceptions. Covers every reachable dashboard entry-point.
 *
 * Accuracy:
 *   - toHaveURL is STRONG — fails on wrong route or unexpected redirect.
 *   - 500-char #app guard rules out blank/error/skeleton pages.
 *   - assertNoJsErrors filters KNOWN_ERRORS; any others fail the test.
 *
 * MCP-UNVALIDATED: Selectors derived from source code (backend was down
 * during scaffolding). Re-validate against live DOM once backend is up.
 */

// ── Main dashboard ─────────────────────────────────────────────────────────────

test.describe('Dashboard — Smoke (Authenticated)', () => {
  test('main dashboard loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/dashboard/)
  })

  test('main dashboard #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('main dashboard has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Manage dashboards route ──────────────────────────────────────────────────

  test('manage dashboard page loads at correct URL', async ({ page }) => {
    await navigateTo(page, 'managedashboard')
    await expect(page).toHaveURL(/\/dashboard\/managedashboard/)
  })

  test('manage dashboard #app renders real content', async ({ page }) => {
    await navigateTo(page, 'managedashboard')
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('manage dashboard has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'managedashboard'))
  })

  // ── Announcements route ───────────────────────────────────────────────────────

  test('announcements page loads at correct URL', async ({ page }) => {
    await navigateTo(page, 'announcements')
    await expect(page).toHaveURL(/\/dashboard\/announcements/)
  })

  test('announcements page #app renders real content', async ({ page }) => {
    await navigateTo(page, 'announcements')
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('announcements page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'announcements'))
  })

  // ── Dashboard editor route (requires real ID) ─────────────────────────────────

  test('dashboard edit page loads at correct URL when a dashboard exists', async ({ page }) => {
    const id = await discoverDashboardId(page)
    test.skip(!id, 'No dashboards in system — create one to enable this test')
    await navigateTo(page, `edit/${id}`)
    await expect(page).toHaveURL(new RegExp(`/dashboard/edit/${id}`))
  })

  test('dashboard edit page #app renders real content', async ({ page }) => {
    const id = await discoverDashboardId(page)
    test.skip(!id, 'No dashboards in system')
    await navigateTo(page, `edit/${id}`)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('dashboard edit page has no JavaScript errors', async ({ page }) => {
    const id = await discoverDashboardId(page)
    test.skip(!id, 'No dashboards in system')
    await assertNoJsErrors(page, () => navigateTo(page, `edit/${id}`))
  })
})

// ─── Browser Refresh — Industry Standard SPA Resilience ───────────────────────
// F5 reload on every route must keep the user on that route with real content.
// Catches store-hydration, route-guard, and bundle-splitting regressions.

test.describe('Dashboard — Browser Refresh (Authenticated)', () => {
  test('refreshing main dashboard stays on /dashboard with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    // Wait for Vue to remount #app — fixed timeout is insufficient on slow hosts
    await page.waitForFunction(
      () => {
        const app = document.querySelector('#app')
        return app && app.innerHTML.length > 200
      },
      { timeout: 20000 }
    )
    await expect(page).toHaveURL(/\/dashboard/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(200)
  })

  test('refreshing manage dashboard stays on /managedashboard with content', async ({ page }) => {
    await navigateTo(page, 'managedashboard')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForFunction(
      () => { const app = document.querySelector('#app'); return app && app.innerHTML.length > 200 },
      { timeout: 20000 }
    )
    await expect(page).toHaveURL(/\/dashboard\/managedashboard/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(200)
  })

  test('refreshing announcements stays on /announcements with content', async ({ page }) => {
    await navigateTo(page, 'announcements')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForFunction(
      () => { const app = document.querySelector('#app'); return app && app.innerHTML.length > 200 },
      { timeout: 20000 }
    )
    await expect(page).toHaveURL(/\/dashboard\/announcements/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(200)
  })

  test('refreshing edit page stays on /edit/:id with content', async ({ page }) => {
    const id = await discoverDashboardId(page)
    test.skip(!id, 'No dashboards in system')
    await navigateTo(page, `edit/${id}`)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForFunction(
      () => { const app = document.querySelector('#app'); return app && app.innerHTML.length > 200 },
      { timeout: 20000 }
    )
    await expect(page).toHaveURL(new RegExp(`/dashboard/edit/${id}`))
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(200)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Full dashboard creation workflow → new dashboard appears in manage list
// QA: Widget drag-and-drop repositioning → layout persists after reload
// QA: Auto-refresh timer triggers re-fetch at set interval
// QA: Dashboard download/export generates correct PDF
// QA: Real-time data updates via websocket reflect immediately
