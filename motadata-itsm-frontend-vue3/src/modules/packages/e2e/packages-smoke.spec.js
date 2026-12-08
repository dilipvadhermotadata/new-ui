import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverPackageId,
} from './packages.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Pins every route entrypoint:
 *   - URL is reached (toHaveURL — STRONG)
 *   - #app paints real content (≥500 chars rules out blank/error pages)
 *   - No unexpected JS errors leak
 */
test.describe('Packages — Smoke (Authenticated)', () => {
  // ── List route ─────────────────────────────────────────────────────────────

  test('list page loads at /admin/packages', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/packages\/?$/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Create route ───────────────────────────────────────────────────────────

  test('create page loads at /admin/packages/create', async ({ page }) => {
    await navigateTo(page, 'create')
    await expect(page).toHaveURL(/\/admin\/packages\/create$/)
  })

  test('create page #app renders real content', async ({ page }) => {
    await navigateTo(page, 'create')
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })

  // ── Detail / Edit route ────────────────────────────────────────────────────

  test('edit page loads at correct URL when a record exists', async ({
    page,
  }) => {
    const id = await discoverPackageId(page)
    test.skip(!id, 'No packages in this environment — create one to enable this test')
    await navigateTo(page, id)
    await expect(page).toHaveURL(new RegExp(`/admin/packages/${id}`))
  })

  test('edit page has no JavaScript errors when a record exists', async ({
    page,
  }) => {
    const id = await discoverPackageId(page)
    test.skip(!id, 'No packages in this environment')
    await assertNoJsErrors(page, () => navigateTo(page, id))
  })
})

// ─── Browser refresh — SPA resilience (Industry Standard) ────────────────────
// Pin every route through a hard reload. Catches store-hydration / route-guard
// regressions invisible to pure navigation tests.
test.describe('Packages — Browser refresh (Authenticated)', () => {
  test('refreshing the list page stays on list with content', async ({
    page,
  }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/packages\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with form', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/packages\/create$/)
    // STRONG: Name input is the first required field on the create form.
    await expect(page.locator('input[placeholder="Name"]').first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Full create → record appears in list with correct name/version/architecture
// QA: Delete from list → confirmation dialog → row removed
// QA: Edit existing package → values persist on reload
// QA: Permission matrix — read-only vs admin role on /admin/packages
// QA: License gate — module hidden when DEPLOYMENT not available
