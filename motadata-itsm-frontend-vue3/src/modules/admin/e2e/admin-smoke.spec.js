import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './admin.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Pins the admin landing route entrypoint:
 *   - URL is reached (toHaveURL — STRONG)
 *   - #app paints real content (≥500 chars rules out blank/error pages)
 *   - No unexpected JS errors leak
 *
 * The admin landing is client-rendered (no page-load API). main.vue redirects
 * to /404 if the user lacks 'admin' in allowed modules — the content assertion
 * still holds in that case (a real page renders either way).
 */
test.describe('Admin — Smoke (Authenticated)', () => {
  test('landing page loads at /admin', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/?$/)
  })

  test('landing page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('landing page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── Browser refresh — SPA resilience (Industry Standard) ────────────────────
// Pin the route through a hard reload. Catches store-hydration / route-guard
// regressions invisible to pure navigation tests.
test.describe('Admin — Browser refresh (Authenticated)', () => {
  test('refreshing the landing page stays on /admin with content', async ({
    page,
  }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Cards visible reflect the tenant's licensed modules and the user's roles
// QA: Every card link resolves to a live admin sub-route (no dead links)
// QA: MSP / multi-tenant / AI-gated cards appear only when the license enables them
// QA: Permission matrix — a non-admin user is redirected to 404 (main.vue:26-28)
