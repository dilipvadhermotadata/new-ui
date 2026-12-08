import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverPatchId,
} from './patch.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Pins every route entrypoint:
 *   - URL is reached (toHaveURL — STRONG)
 *   - #app paints real content (≥500 chars rules out blank/error pages)
 *   - No unexpected JS errors leak
 */
test.describe('Patch — Smoke (Authenticated)', () => {
  // ── List route ─────────────────────────────────────────────────────────────

  test('list page loads at /patch', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/patch\/?$/)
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

  test('create page loads at /patch/create', async ({ page }) => {
    await navigateTo(page, 'create')
    await expect(page).toHaveURL(/\/patch\/create$/)
  })

  test('create page #app renders real content', async ({ page }) => {
    await navigateTo(page, 'create')
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })

  // ── Detail route ───────────────────────────────────────────────────────────

  test('detail page loads at correct URL when a record exists', async ({
    page,
  }) => {
    const id = await discoverPatchId(page)
    test.skip(!id, 'No patches in this environment — sync patches to enable this test')
    await navigateTo(page, id)
    await expect(page).toHaveURL(new RegExp(`/patch/${id}`))
  })

  test('detail page has no JavaScript errors when a record exists', async ({
    page,
  }) => {
    const id = await discoverPatchId(page)
    test.skip(!id, 'No patches in this environment')
    await assertNoJsErrors(page, () => navigateTo(page, id))
  })
})

// ─── Browser refresh — SPA resilience (Industry Standard) ────────────────────
// Pin every route through a hard reload. Catches store-hydration / route-guard
// regressions invisible to pure navigation tests.
test.describe('Patch — Browser refresh (Authenticated)', () => {
  test('refreshing the list page stays on list with content', async ({
    page,
  }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/patch\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with form', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/patch\/create$/)
    // STRONG: title input is the auto-focus first required field on the
    // manual create form (manual-patch-form.vue:11).
    await expect(page.locator('#title-input input').first()).toBeVisible()
  })

  test('refreshing the auto-patch-test sub-list stays on the route', async ({
    page,
  }) => {
    await navigateTo(page, 'auto-patch-test')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/patch\/auto-patch-test$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing automatic-patch-deployment stays on the route', async ({
    page,
  }) => {
    await navigateTo(page, 'automatic-patch-deployment')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/patch\/automatic-patch-deployment$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Full manual-patch create → record appears in list with correct title/severity/release date
// QA: Patch download → file lands in browser downloads, completion toast visible
// QA: Sync patches workflow → catalog refresh, new patches appear in list
// QA: Permission matrix — admin vs technician on /patch
// QA: License gate — PATCH module hidden when license absent (upgrade-plan redirect)
