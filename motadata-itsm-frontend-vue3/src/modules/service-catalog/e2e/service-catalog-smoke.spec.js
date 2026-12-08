import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, discoverIdFromList, SUB_RESOURCES } from './service-catalog.fixture'

/**
 * SMOKE TESTS — Dev Owned (service-catalog)
 *
 * STRONG URL assertions, 500-char #app floor, JS-error capture. Pins every
 * route entry-point including the requester view and the 6 nested create pages.
 */
test.describe('Service Catalog — Smoke (Authenticated)', () => {

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/service-catalog\/?$/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('create page loads at correct URL', async ({ page }) => {
    await navigateTo(page, 'create')
    await expect(page).toHaveURL(/\/service-catalog\/create/)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })

  test('request-service (requester) page loads', async ({ page }) => {
    await navigateTo(page, 'request-service')
    await expect(page).toHaveURL(/\/service-catalog\/request-service/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('edit page loads at correct URL', async ({ page }) => {
    const id = await discoverIdFromList(page)
    test.skip(!id, 'No services in catalog')
    await navigateTo(page, id)
    await expect(page).toHaveURL(new RegExp(`/service-catalog/${id}`))
  })

  test('edit page has no JavaScript errors', async ({ page }) => {
    const id = await discoverIdFromList(page)
    test.skip(!id, 'No services in catalog')
    await assertNoJsErrors(page, () => navigateTo(page, id))
  })
})

// ─── Nested sub-resource create pages (each needs a valid service id) ──────────
test.describe('Service Catalog — Sub-resource create pages (Authenticated)', () => {
  for (const sub of SUB_RESOURCES) {
    test(`"${sub}/create" loads at correct URL`, async ({ page }) => {
      const id = await discoverIdFromList(page)
      test.skip(!id, 'No services in catalog')
      await navigateTo(page, `${id}/${sub}/create`)
      await expect(page).toHaveURL(new RegExp(`/service-catalog/${id}/${sub}/create`))
      const content = await page.locator('#app').innerHTML()
      expect(content.length).toBeGreaterThan(500)
    })
  }
})

// ─── Browser refresh — SPA Resilience ─────────────────────────────────────────
test.describe('Service Catalog — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/service-catalog\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with the Create button', async ({ page }) => {
    await navigateTo(page, 'create')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/service-catalog\/create/)
    await expect(page.getByRole('button', { name: 'Create', exact: true }).first()).toBeVisible()
  })

  test('refreshing the edit page stays on edit URL when a service exists', async ({ page }) => {
    const id = await discoverIdFromList(page)
    test.skip(!id, 'No services in catalog')
    await navigateTo(page, id)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/service-catalog/${id}`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Full catalog item lifecycle (create → configure tabs → publish → request)
