import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverComputerId,
  CONFIG_TYPE,
} from './computer.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Pins every route entrypoint for the canonical configType:
 *   - URL is reached (toHaveURL — STRONG)
 *   - #app paints real content (≥500 chars rules out blank/error pages)
 *   - No unexpected JS errors leak
 *
 * main.vue may redirect to upgrade-plan / 404 when the PATCH+DEPLOYMENT
 * license / module is unavailable — the content assertion still holds.
 */
test.describe('Computer — Smoke (Authenticated)', () => {
  // ── List route ─────────────────────────────────────────────────────────────

  test('list page loads at /computer/<configType>', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(new RegExp(`/computer/${CONFIG_TYPE}/?$`))
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Detail route (record-dependent) ────────────────────────────────────────

  test('detail page loads at correct URL when a record exists', async ({
    page,
  }) => {
    const id = await discoverComputerId(page)
    test.skip(
      !id,
      'No endpoints in this environment — enroll an agent to enable this test'
    )
    await navigateTo(page, id)
    await expect(page).toHaveURL(
      new RegExp(`/computer/${CONFIG_TYPE}/${id}$`)
    )
  })

  test('detail page has no JavaScript errors when a record exists', async ({
    page,
  }) => {
    const id = await discoverComputerId(page)
    test.skip(!id, 'No endpoints in this environment')
    await assertNoJsErrors(page, () => navigateTo(page, id))
  })
})

// ─── Browser refresh — SPA resilience (Industry Standard) ────────────────────
// Pin every route through a hard reload. Catches store-hydration / route-guard
// regressions invisible to pure navigation tests.
test.describe('Computer — Browser refresh (Authenticated)', () => {
  test('refreshing the list page stays on list with content', async ({
    page,
  }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/computer/${CONFIG_TYPE}/?$`))
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the detail page stays on the detail route with content', async ({
    page,
  }) => {
    const id = await discoverComputerId(page)
    test.skip(!id, 'No endpoints in this environment')
    await navigateTo(page, id)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(
      new RegExp(`/computer/${CONFIG_TYPE}/${id}$`)
    )
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: List shows the correct count of enrolled endpoints for the configType
// QA: Auto-refresh timer counts down and refreshes the list at zero
// QA: Scan-now / scan-vulnerability actions trigger and surface success toasts
// QA: License gate — upgrade-plan shown when PATCH+DEPLOYMENT license absent
// QA: Permission matrix — technician vs admin on /computer
