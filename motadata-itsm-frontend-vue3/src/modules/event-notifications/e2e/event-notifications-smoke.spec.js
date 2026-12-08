import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, discoverNotificationRef } from './event-notifications.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/event-notifications/  (3-tab hub + edit routes)
 *
 * Accuracy: URL assertion is STRONG (toHaveURL fails on wrong route).
 *           #app content uses a 500-char floor — catches blank/error pages.
 *           JS-error assertion fails on any uncaught exception (minus KNOWN_ERRORS).
 */
test.describe('Event Notifications — Smoke (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let ref = null // { moduleName, id }

  // ── List route ──────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/event-notifications\/?$/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page renders the "Event Notifications" header', async ({ page }) => {
    await navigateTo(page)
    // MCP-confirmed h4 heading
    await expect(page.getByRole('heading', { name: 'Event Notifications' }).first()).toBeVisible()
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Edit route (app notification) ──────────────────────────────────────────

  test('discover an app-notification record from the list API', async ({ page }) => {
    ref = await discoverNotificationRef(page)
    expect(ref === null || typeof ref.id === 'string').toBeTruthy()
  })

  test('app-notification edit page loads at correct URL', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    await expect(page).toHaveURL(
      new RegExp(`/admin/event-notifications/${ref.moduleName}/${ref.id}`)
    )
  })

  test('app-notification edit page has no unexpected JavaScript errors', async ({ page }) => {
    test.skip(!ref, 'No notification record discovered')
    await assertNoJsErrors(page, () => navigateTo(page, `${ref.moduleName}/${ref.id}`))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
test.describe('Event Notifications — Browser refresh (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let ref = null

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/event-notifications\/?$/)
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
      new RegExp(`/admin/event-notifications/${ref.moduleName}/${ref.id}`)
    )
    await expect(page.getByRole('button', { name: /^Update$/i }).first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Toggle a notification → enabled state persists after reload
// QA: Notification actually fires on the matching event
