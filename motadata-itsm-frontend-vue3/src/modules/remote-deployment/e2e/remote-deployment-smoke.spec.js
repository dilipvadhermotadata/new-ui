import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverRemoteDeploymentId,
  CONFIG_TYPE,
} from './remote-deployment.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Pins every route entrypoint for the canonical configType:
 *   - URL is reached (toHaveURL — STRONG)
 *   - #app paints real content (≥500 chars rules out blank/error pages)
 *   - No unexpected JS errors leak
 *
 * All routes require a :configType path param. Tests use the canonical
 * patch_remote_deployment configType because it is the most likely to have
 * seed data in dev/QA.
 */
test.describe('Remote Deployment — Smoke (Authenticated)', () => {
  // ── List route ─────────────────────────────────────────────────────────────

  test('list page loads at /remote-deployment/<configType>', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/?$`)
    )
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

  test('create page loads at /remote-deployment/<configType>/create', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await expect(page).toHaveURL(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/create$`)
    )
  })

  test('create page #app renders real content', async ({ page }) => {
    await navigateTo(page, 'create')
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('create page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })

  // ── Detail route (record-dependent) ────────────────────────────────────────

  test('detail page loads at correct URL when a record exists', async ({
    page,
  }) => {
    const id = await discoverRemoteDeploymentId(page)
    test.skip(
      !id,
      'No remote-deployment records in this environment — create one to enable this test'
    )
    await navigateTo(page, id)
    await expect(page).toHaveURL(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/${id}$`)
    )
  })

  test('detail page has no JavaScript errors when a record exists', async ({
    page,
  }) => {
    const id = await discoverRemoteDeploymentId(page)
    test.skip(!id, 'No remote-deployment records in this environment')
    await assertNoJsErrors(page, () => navigateTo(page, id))
  })

  // ── Edit route (record-dependent) ──────────────────────────────────────────

  test('edit page loads at correct URL when a record exists', async ({
    page,
  }) => {
    const id = await discoverRemoteDeploymentId(page)
    test.skip(!id, 'No remote-deployment records in this environment')
    await navigateTo(page, `edit/${id}`)
    await expect(page).toHaveURL(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/edit/${id}$`)
    )
  })
})

// ─── Browser refresh — SPA resilience (Industry Standard) ────────────────────
// Pin every route through a hard reload. Catches store-hydration / route-guard
// regressions invisible to pure navigation tests.
test.describe('Remote Deployment — Browser refresh (Authenticated)', () => {
  test('refreshing the list page stays on list with content', async ({
    page,
  }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/?$`)
    )
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with publish button', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/create$`)
    )
    // STRONG: #publish-btn is on the create-page header and is always
    // rendered (see create.vue:25), so it survives refresh.
    await expect(page.locator('#publish-btn').first()).toBeVisible()
  })

  test('refreshing the detail page stays on detail with content', async ({
    page,
  }) => {
    const id = await discoverRemoteDeploymentId(page)
    test.skip(!id, 'No remote-deployment records in this environment')
    await navigateTo(page, id)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/${id}$`)
    )
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the edit page stays on edit with content', async ({
    page,
  }) => {
    const id = await discoverRemoteDeploymentId(page)
    test.skip(!id, 'No remote-deployment records in this environment')
    await navigateTo(page, `edit/${id}`)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/edit/${id}$`)
    )
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Full create → publish → record visible in list with status "Ready to Deploy"
// QA: Switch configType (patch → packages → registry) preserves per-tab state
// QA: Detail page next/previous navigation cycles through neighbouring IDs
// QA: Cancel remote deployment workflow → record status flips to "Cancelled"
// QA: Permission matrix — admin vs technician on /remote-deployment
// QA: License gate — module hidden when patch/packages license absent
