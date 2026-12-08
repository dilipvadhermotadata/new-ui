import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverRegistryTemplateId,
  skipIfGated,
} from './registry-template.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Pins every route entrypoint:
 *   - URL is reached (toHaveURL — STRONG)
 *   - #app paints real content (≥500 chars rules out blank/error pages)
 *   - No unexpected JS errors leak
 */
test.describe('Registry Template — Smoke (Authenticated)', () => {
  // Registry Template is license-gated — skip cleanly when it 404s for this
  // account rather than failing every assertion for one environmental reason.
  test.beforeEach(async ({ page }) => {
    await skipIfGated(test, page)
  })

  // ── List route ─────────────────────────────────────────────────────────────

  test('list page loads at /admin/registry-template', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/registry-template\/?$/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Create route ───────────────────────────────────────────────────────────

  test('create page loads at /admin/registry-template/create', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await expect(page).toHaveURL(/\/admin\/registry-template\/create$/)
  })

  test('create page #app renders real content', async ({ page }) => {
    await navigateTo(page, 'create')
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('create page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })

  // ── Edit route (record-dependent) ──────────────────────────────────────────

  test('edit page loads at correct URL when a record exists', async ({
    page,
  }) => {
    const id = await discoverRegistryTemplateId(page)
    test.skip(
      !id,
      'No registry templates in this environment — create one to enable this test'
    )
    await navigateTo(page, `edit/${id}`)
    await expect(page).toHaveURL(
      new RegExp(`/admin/registry-template/edit/${id}$`)
    )
  })
})

// ─── Browser refresh — SPA resilience (Industry Standard) ────────────────────
// Pin every route through a hard reload. Catches store-hydration / route-guard
// regressions invisible to pure navigation tests.
test.describe('Registry Template — Browser refresh (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await skipIfGated(test, page)
  })

  test('refreshing the list page stays on list with content', async ({
    page,
  }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/registry-template\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with the form', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/registry-template\/create$/)
    // STRONG: the auto-focus Name input survives refresh
    // (registry-template-form.vue:10).
    await expect(page.locator('#name-input input').first()).toBeVisible()
  })

  test('refreshing the edit page stays on the edit route with content', async ({
    page,
  }) => {
    const id = await discoverRegistryTemplateId(page)
    test.skip(!id, 'No registry templates in this environment')
    await navigateTo(page, `edit/${id}`)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(
      new RegExp(`/admin/registry-template/edit/${id}$`)
    )
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Full create → registry template appears in the list with correct name
// QA: Edit → changes persist on reload
// QA: Delete → confirmation dialog → row removed from list
// QA: Registry items add/remove/validate within the form
// QA: Permission matrix — technician vs admin on /admin/registry-template
