import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, MODULE_TYPE } from './status.fixture'

/**
 * STATUS — SMOKE TESTS (Dev Owned)
 *
 * Single type-scoped route — /admin/status?type=<module>. The ?type param is
 * REQUIRED (missing/invalid → 404), so every navigation includes it.
 *
 * Accuracy: URL assertion is STRONG; JS-error assertion fails on any uncaught
 * exception; #app content uses a 500-char minimum to catch blank/error pages.
 */
test.describe('Status — Smoke (Authenticated)', () => {

  test('status page loads at correct URL with the type param', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(new RegExp(`/admin/status\\?type=${MODULE_TYPE}`))
  })

  test('status page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('status page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// A hard reload must keep the user on the type-scoped status page (catches the
// route-guard 404 redirect firing on hydration when the query param is dropped).
test.describe('Status — Browser refresh (Authenticated)', () => {

  test('refreshing keeps the type-scoped status page with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/admin/status\\?type=${MODULE_TYPE}`))
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Add status → appears in the list
// QA: Mark a status default → previous default unset
// QA: Reorder statuses (drag) → order persists after reload
// QA: Delete/disable status → removed/moved correctly
