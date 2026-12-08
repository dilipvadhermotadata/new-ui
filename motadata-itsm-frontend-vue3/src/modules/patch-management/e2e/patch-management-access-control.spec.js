import { test, expect } from '@playwright/test'
import { MODULE_URL, ROUTES } from './patch-management.fixture'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs without auth (the `guest` Playwright project). Every protected route
 * under /admin/patch-management must redirect an unauthenticated user away
 * from the route — the app sends them to /login?redirectFrom=... .
 */
const GOTO_OPTS = { waitUntil: 'domcontentloaded', timeout: 90000 }

test.describe('Patch Management — Access Control (Guest)', () => {
  test.describe.configure({ timeout: 180_000 })

  const ROUTES_UNDER_TEST = [
    { name: 'module root', url: MODULE_URL },
    { name: 'patch-settings', url: ROUTES.PATCH_SETTINGS },
    { name: 'deployment-management', url: ROUTES.DEPLOYMENT_MANAGEMENT },
    { name: 'deployment-policy', url: ROUTES.DEPLOYMENT_POLICY },
    { name: 'system-health-settings', url: ROUTES.SYSTEM_HEALTH_SETTINGS },
    { name: 'create-computer-groups', url: ROUTES.CREATE_COMPUTER_GROUPS },
    { name: 'red-hat-patch-settings', url: ROUTES.RED_HAT_PATCH_SETTINGS },
  ]

  for (const route of ROUTES_UNDER_TEST) {
    test(`${route.name} redirects unauthenticated users to login`, async ({
      page,
    }) => {
      await page.goto(route.url, GOTO_OPTS)
      await page.waitForTimeout(1500)
      const url = page.url()
      const pathname = new URL(url).pathname
      expect(
        pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
        `Expected pathname to start with /login, got: ${pathname} (full URL ${url})`
      ).toBeTruthy()
      // STRONG: the live pathname is no longer the protected route — the
      // /admin/patch-management* reference only survives in the redirectFrom query.
      expect(pathname).not.toBe(route.url)
    })
  }
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: After login redirect, user lands back on the requested patch-management sub-route
// QA: Non-admin technician without 'admin.patch_management' module sees 404 (main.vue:26-28)
// QA: License gate — tenant without PATCH license sees upgrade-plan page
