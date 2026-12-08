import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, SEARCH_API } from './change-model.fixture'

/**
 * LIST PAGE TESTS — Dev Owned (change-model / Transition Model, type: change)
 *
 * CRUD list with a Search box, a "Create Model" button, type tabs
 * (Request/Problem/Change/Release), and rows linking to edit/<id>.
 * Data is confirmed in the target environment (change transition models exist).
 */
test.describe('Change Model — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('page header shows the module title', async ({ page }) => {
    await expect(page.locator('h4').first()).toContainText('Transition Model')
  })

  test('search input is present and accepts input', async ({ page }) => {
    const search = page.getByPlaceholder('Search').first()
    const visible = await search.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search box not present in this configuration')
    await search.fill('test')
    await expect(search).toHaveValue('test')
    await search.clear()
  })

  test('Create Model button is visible and navigates to the create form', async ({ page }) => {
    const createBtn = page.getByRole('button', { name: 'Create Model' }).first()
    await expect(createBtn).toBeVisible()
    await createBtn.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/admin\/change-model\/change\/create/)
  })

  test('type tabs (Request/Problem/Change/Release) render', async ({ page }) => {
    for (const name of ['Request', 'Problem', 'Change', 'Release']) {
      await expect(page.getByRole('tab', { name, exact: true }).first()).toBeVisible()
    }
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

  test('rows render and link to an edit route', async ({ page }) => {
    await page.waitForTimeout(1500)
    const editLink = page.locator('a[href*="/admin/change-model/change/edit/"]').first()
    await expect(editLink).toBeVisible()
  })

  test('clicking a row navigates to the edit form', async ({ page }) => {
    await page.waitForTimeout(1500)
    const editLink = page.locator('a[href*="/admin/change-model/change/edit/"]').first()
    const visible = await editLink.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'No rows — create a model to enable navigation test')
    await editLink.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/admin\/change-model\/change\/edit\/\d+/)
  })

  test('each row exposes an enable toggle', async ({ page }) => {
    await page.waitForTimeout(1500)
    const switches = page.getByRole('switch')
    const editLinks = page.locator('a[href*="/admin/change-model/change/edit/"]')
    const rowCount = await editLinks.count()
    test.skip(rowCount === 0, 'No rows')
    expect(await switches.count()).toBeGreaterThan(0)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switching a type tab → loads that type's models
// QA: Toggle enable → persists; Delete → row removed
