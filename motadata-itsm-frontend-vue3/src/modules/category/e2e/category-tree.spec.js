import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, TREE_API } from './category.fixture'
import { CategoryTreePage } from './CategoryTreePage'

/**
 * CATEGORY — TREE / EXPLORER TESTS (Dev Owned)
 *
 * Accuracy: source-derived selectors. Add/edit/reorder are inline drawers —
 *           opening the add drawer is verified here; deeper form validation
 *           lives in category-create.spec.js.
 *
 * Tree-load API: GET /<module>/category.
 */
test.describe('Category — Tree / Explorer (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
    await new CategoryTreePage(page).waitForTree()
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('tree container is visible', async ({ page }) => {
    const treePage = new CategoryTreePage(page)
    await expect(treePage.tree).toBeVisible()
  })

  test('module tabs are visible', async ({ page }) => {
    const treePage = new CategoryTreePage(page)
    await expect(treePage.moduleTabs).toBeVisible()
  })

  test('search input is present and accepts input', async ({ page }) => {
    const treePage = new CategoryTreePage(page)
    await expect(treePage.searchInput).toBeVisible()
    await treePage.searchInput.fill('test')
    await expect(treePage.searchInput).toHaveValue('test')
    await treePage.searchInput.clear()
  })

  test('re-order button is present', async ({ page }) => {
    const treePage = new CategoryTreePage(page)
    await expect(treePage.reorderButton).toBeVisible()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('page-load tree API (GET /<module>/category) fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(TREE_API) &&
        resp.request().method() === 'GET' &&
        !resp.url().includes('keywords'),
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(response, 'Tree GET API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation (inline drawer — no route) ─────────────────────────────────

  test('clicking "Add Category" opens the inline drawer form', async ({ page }) => {
    const treePage = new CategoryTreePage(page)
    await expect(treePage.addButton).toBeVisible()
    await treePage.addButton.click()
    // STRONG: the drawer form's name field appears (and save button).
    await expect(page.locator('#name-input input').first()).toBeVisible()
    await expect(page.locator('#save-update-btn')).toBeVisible()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by name → tree filters to matching nodes
// QA: Module-tab switch → tree reloads with that module's categories
// QA: Add category → node appears; add sub-category → nests correctly
// QA: Reorder via sort drawer → order persists after reload
// QA: Archive/delete → confirmation modal + node removed
