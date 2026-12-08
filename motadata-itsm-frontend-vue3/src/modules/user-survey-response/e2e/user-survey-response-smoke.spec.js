import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, MODULE_CONTAINER } from './user-survey-response.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * The survey-response page is PUBLIC (meta.public:true) and runs in the
 * authenticated project here purely to confirm it loads cleanly. Even with no
 * token it renders a real card (header labels) — so #app must hold real content
 * and no uncaught JS errors must leak.
 *
 * Accuracy: URL assertion is STRONG (toHaveURL fails on wrong route). The
 * module container is a real, page-specific selector. JS-error assertion fails
 * on any uncaught exception.
 */
test.describe('User Survey Response — Smoke', () => {

  test('page loads at the correct public URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/user-survey-response/)
  })

  test('module container renders', async ({ page }) => {
    await navigateTo(page)
    // Real, page-specific selector from main.vue — not a generic body check.
    await expect(page.locator(MODULE_CONTAINER)).toBeVisible()
  })

  test('#app renders real content', async ({ page }) => {
    await navigateTo(page)
    // 500 chars rules out a blank or crashed page.
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// A hard reload on a public LoginLayout route must keep the user on the page
// with content. Catches store-hydration, public-route-guard, and bundle-split
// regressions that pure navigation misses.
test.describe('User Survey Response — Browser refresh', () => {

  test('refreshing keeps the user on the page with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/user-survey-response/)
    await expect(page.locator(MODULE_CONTAINER)).toBeVisible()
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Valid uarToken → survey form renders the configured custom fields
// QA: Submit answers → POST saveresponse → "thank you" confirmation renders
// QA: Already-submitted token → "survey already submitted" state
