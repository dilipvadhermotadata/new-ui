import { test, expect } from '@playwright/test'
import {
  navigateToBuilder,
  waitForBuilderLoad,
  assertNoJsErrors,
  MODULE_NAME,
  SECONDARY_MODULE_NAME,
} from './form.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * Pins the form-builder route entrypoint:
 *   - URL is reached (toHaveURL — STRONG)
 *   - #app paints real content (≥500 chars rules out blank/error pages)
 *   - the draggable palette + drop-canvas actually render (Designer shape)
 *   - no unexpected JS errors leak
 *
 * All anchors below were captured live from /admin/form/product on the QA
 * server — palette heading "Custom Fields", canvas heading "<Module> Form",
 * and the empty-state "No Element Found ...".
 */
test.describe('Form Builder — Smoke (Authenticated)', () => {
  test('builder loads at /admin/form/product', async ({ page }) => {
    await navigateToBuilder(page)
    await expect(page).toHaveURL(/\/admin\/form\/product\/?$/)
  })

  test('builder #app renders real content', async ({ page }) => {
    await navigateToBuilder(page)
    await waitForBuilderLoad(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('builder renders the draggable field palette', async ({ page }) => {
    await navigateToBuilder(page)
    await waitForBuilderLoad(page)
    // controls.vue palette — STRONG: the "Custom Fields" heading plus the
    // field-group labels prove the palette mounted, not a blank shell.
    await expect(
      page.getByRole('heading', { name: 'Custom Fields', exact: true })
    ).toBeVisible()
    await expect(page.getByText('Text Fields', { exact: true })).toBeVisible()
    await expect(page.getByText('Text Input', { exact: true })).toBeVisible()
    await expect(page.getByText('Dropdown', { exact: true })).toBeVisible()
  })

  test('builder renders the preview canvas with its empty-state', async ({
    page,
  }) => {
    await navigateToBuilder(page)
    await waitForBuilderLoad(page)
    // preview.vue canvas — STRONG: the "<Module> Form" heading + empty-state
    // message captured live. The module label is "Product".
    await expect(
      page.getByRole('heading', { name: /Form$/ })
    ).toBeVisible()
    await expect(
      page.getByText('No Element Found', { exact: false })
    ).toBeVisible()
  })

  test('builder has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToBuilder(page))
  })

  test('builder loads for a second entity (purchase)', async ({ page }) => {
    await navigateToBuilder(page, SECONDARY_MODULE_NAME)
    await expect(page).toHaveURL(/\/admin\/form\/purchase/)
    await waitForBuilderLoad(page)
    // Same palette renders regardless of entity — proves the route param
    // resolves and the builder is not product-specific.
    await expect(
      page.getByRole('heading', { name: 'Custom Fields', exact: true })
    ).toBeVisible()
  })
})

// ─── Browser refresh — SPA resilience (Industry Standard) ────────────────────
// Pin the builder route through a hard reload. Catches store-hydration /
// route-guard regressions invisible to pure navigation tests.
test.describe('Form Builder — Browser refresh (Authenticated)', () => {
  test('refreshing the builder stays on the route with the palette', async ({
    page,
  }) => {
    await navigateToBuilder(page)
    await waitForBuilderLoad(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/form\/product\/?$/)
    // STRONG: the palette survives the reload — proves the param route
    // re-hydrates, not just that #app has bytes.
    await expect(
      page.getByRole('heading', { name: 'Custom Fields', exact: true })
    ).toBeVisible()
  })

  test('refreshing the secondary builder stays on its route', async ({
    page,
  }) => {
    await navigateToBuilder(page, SECONDARY_MODULE_NAME)
    await waitForBuilderLoad(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/form\/purchase/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Drag a "Text Input" from the palette onto the canvas → field appears
// QA: Reorder fields via drag → order persists
// QA: Edit a dropped field's properties (label, mandatory) → preview updates
// QA: Save the form → reload → fields persist
// QA: Per-entity excluded-control rules (e.g. user/feedback hide section+upload)
// QA: Permission matrix — technician vs admin on /admin/form/:moduleName
