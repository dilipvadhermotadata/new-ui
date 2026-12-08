import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './calendar.fixture'

/**
 * CALENDAR — SMOKE TESTS (Dev Owned)
 *
 * Single-route module — only /calendar exists (a tabbed visualization).
 * Smoke covers the one URL + a hard refresh.
 *
 * Accuracy: URL assertion is STRONG; JS-error assertion fails on any uncaught
 * exception; #app content uses a 500-char minimum to catch blank/error pages.
 */
test.describe('Calendar — Smoke (Authenticated)', () => {

  test('calendar page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/calendar\/?$/)
  })

  test('calendar page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('calendar page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
test.describe('Calendar — Browser refresh (Authenticated)', () => {

  test('refreshing the calendar page stays on calendar with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/calendar\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Calendar events render for the selected module on correct dates
// QA: Mark leave → leave appears on the technician leave calendar
// QA: Filter by module/technician/group → events update correctly
