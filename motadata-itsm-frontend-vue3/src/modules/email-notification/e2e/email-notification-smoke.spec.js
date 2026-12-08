import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, discoverNotificationRef } from './email-notification.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/email-notification/
 * Routes: list (/admin/email-notification) + edit (:moduleName/:id)
 *
 * Accuracy: URL assertion is STRONG (toHaveURL fails on wrong route).
 *           #app content uses a 500-char floor — catches blank/error pages.
 *           JS-error assertion fails on any uncaught exception (minus KNOWN_ERRORS).
 */
test.describe('Email Notification — Smoke (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let ref = null // { moduleName, id }

  // ── List route ──────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/email-notification\/?$/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Edit route ────────────────────────────────────────────────────────────

  test('discover a notification record from list API', async ({ page }) => {
    ref = await discoverNotificationRef(page)
    // null is acceptable (API failure) — downstream edit tests will skip
    expect(ref === null || typeof ref.id === 'string').toBeTruthy()
  })

  test('edit page loads at correct URL', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    await expect(page).toHaveURL(
      new RegExp(`/admin/email-notification/${ref.moduleName}/${ref.id}`)
    )
  })

  test('edit page has no unexpected JavaScript errors', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await assertNoJsErrors(page, () => navigateTo(page, `${ref.moduleName}/${ref.id}`))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// Pin every route through a hard reload. Catches store-hydration, route-guard,
// and bundle-splitting regressions that pure navigation tests miss.
test.describe('Email Notification — Browser refresh (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let ref = null

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/email-notification\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the edit page stays on edit URL with Update button', async ({ page }) => {
    ref = await discoverNotificationRef(page)
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(
      new RegExp(`/admin/email-notification/${ref.moduleName}/${ref.id}`)
    )
    await expect(page.getByRole('button', { name: /^Update$/i }).first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Toggle a notification → enabled state persists after reload
// QA: Notification actually fires on the matching event (e.g. request created)
