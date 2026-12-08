import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  MODULE_URL,
  DEFAULT_LANDING_URL,
  ROUTES,
} from './patch-management.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Pins every entrypoint:
 *   - URL is reached (toHaveURL — STRONG)
 *   - #app paints real content (≥500 chars rules out blank/error pages)
 *   - Module redirect: bare /admin/patch-management lands on /patch-settings
 *   - No unexpected JS errors leak
 */
test.describe('Patch Management — Smoke (Authenticated)', () => {
  test.describe.configure({ timeout: 180_000 })

  // ── Module root: redirect behaviour ────────────────────────────────────────

  test('bare module URL redirects to /patch-settings', async ({ page }) => {
    await navigateTo(page, MODULE_URL)
    // STRONG: redirect is defined in patch-management-routes.js:9 with
    // `redirect: () => ({ name: 'admin.patch-management.patch-settings' })`.
    await expect(page).toHaveURL(new RegExp(`${DEFAULT_LANDING_URL}$`))
  })

  test('bare module URL #app renders real content after redirect', async ({
    page,
  }) => {
    await navigateTo(page, MODULE_URL)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  // ── Per-route: load + paint + clean console ────────────────────────────────

  const SETTLED_ROUTES = [
    { name: 'patch-settings', url: ROUTES.PATCH_SETTINGS },
    { name: 'deployment-management', url: ROUTES.DEPLOYMENT_MANAGEMENT },
    { name: 'deployment-policy', url: ROUTES.DEPLOYMENT_POLICY },
    { name: 'system-health-settings', url: ROUTES.SYSTEM_HEALTH_SETTINGS },
    { name: 'create-computer-groups', url: ROUTES.CREATE_COMPUTER_GROUPS },
    { name: 'red-hat-patch-settings', url: ROUTES.RED_HAT_PATCH_SETTINGS },
  ]

  for (const route of SETTLED_ROUTES) {
    test(`${route.name} loads at ${route.url}`, async ({ page }) => {
      await navigateTo(page, route.url)
      await expect(page).toHaveURL(new RegExp(`${route.url}$`))
    })

    test(`${route.name} #app renders real content`, async ({ page }) => {
      await navigateTo(page, route.url)
      const content = await page.locator('#app').innerHTML()
      expect(content.length).toBeGreaterThan(500)
    })
  }

  // ── Console hygiene on the default landing ────────────────────────────────

  test('default landing has no unexpected JavaScript errors', async ({
    page,
  }) => {
    await assertNoJsErrors(page, () => navigateTo(page, DEFAULT_LANDING_URL))
  })
})

// ─── Browser refresh — SPA resilience (Industry Standard) ────────────────────
// Pin every page-rendering route through a hard reload. Catches
// store-hydration / route-guard regressions invisible to pure navigation.
test.describe('Patch Management — Browser refresh (Authenticated)', () => {
  test.describe.configure({ timeout: 180_000 })

  for (const route of [
    { name: 'patch-settings', url: ROUTES.PATCH_SETTINGS },
    { name: 'deployment-management', url: ROUTES.DEPLOYMENT_MANAGEMENT },
    { name: 'deployment-policy', url: ROUTES.DEPLOYMENT_POLICY },
    { name: 'system-health-settings', url: ROUTES.SYSTEM_HEALTH_SETTINGS },
    { name: 'create-computer-groups', url: ROUTES.CREATE_COMPUTER_GROUPS },
    { name: 'red-hat-patch-settings', url: ROUTES.RED_HAT_PATCH_SETTINGS },
  ]) {
    test(`refreshing ${route.name} stays on the route with content`, async ({
      page,
    }) => {
      await navigateTo(page, route.url)
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 90000 })
      await page.waitForTimeout(2500)
      await expect(page).toHaveURL(new RegExp(`${route.url}$`))
      const content = await page.locator('#app').innerHTML()
      expect(content.length).toBeGreaterThan(500)
    })
  }
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Sidebar/breadcrumb shows "Patch Management" on every sub-route
// QA: Tab switches inside patch-settings persist on browser navigation
// QA: Permission gate — non-admin role gets 404 (main.vue:26-28 enforces 'admin.patch_management')
// QA: License — tenant without PATCH license redirects to upgrade-plan
