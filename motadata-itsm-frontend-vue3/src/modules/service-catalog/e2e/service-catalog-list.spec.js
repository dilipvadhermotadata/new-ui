import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, SEARCH_API } from './service-catalog.fixture'

/**
 * LIST PAGE TESTS — Dev Owned (service-catalog)
 *
 * Two-panel layout: a category tree (left) + a services grid (right) with an
 * "Add Service" button and cards linking to /service-catalog/<id>.
 * Data is confirmed in the target environment (multiple services).
 */
function serviceCards(page) {
  return page.locator('a[href*="/service-catalog/"]').filter({ has: page.locator('h6') })
}

test.describe('Service Catalog — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('page header shows the module title', async ({ page }) => {
    await expect(page.locator('h4').first()).toContainText('Service Catalog')
  })

  test('category tree renders with categories', async ({ page }) => {
    const tree = page.getByRole('tree').first()
    await expect(tree).toBeVisible()
    await expect(page.getByRole('treeitem', { name: /All Service Categories/ }).first()).toBeVisible()
  })

  test('Add Service button navigates to the create form', async ({ page }) => {
    const addBtn = page.getByRole('button', { name: 'Add Service' }).first()
    await expect(addBtn).toBeVisible()
    await addBtn.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/service-catalog\/create/)
  })

  test('service cards render', async ({ page }) => {
    await page.waitForTimeout(1500)
    const count = await serviceCards(page).count()
    expect(count).toBeGreaterThan(0)
  })

  test('page-load search API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(SEARCH_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)
    await navigateTo(page)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('clicking a service card navigates to its edit page', async ({ page }) => {
    await page.waitForTimeout(1500)
    const card = serviceCards(page).first()
    const visible = await card.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'No service cards — create a service to enable navigation test')
    await card.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/service-catalog\/\d+/)
  })

  test('services search box is present and accepts input', async ({ page }) => {
    // The services panel has its own Search box (the list has two; use the last).
    // Use expect().toBeVisible (auto-retries) — the heavy grid renders late.
    const search = page.getByPlaceholder('Search').last()
    await expect(search).toBeVisible({ timeout: 10000 })
    await search.fill('test')
    await expect(search).toHaveValue('test')
    await search.clear()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Selecting a category filters the services grid
// QA: Duplicate / Delete a service → grid updates
// QA: Load More paginates additional services
