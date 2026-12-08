import { test, expect } from '@playwright/test'
import {
  navigateToEdit,
  waitForFormLoad,
  assertNoJsErrors,
  discoverIdFromApi,
  RECORD_API,
} from './access-scope.fixture'

/**
 * EDIT FORM TESTS — Dev Owned
 *
 * Edit reuses AccessScopeConfigurationForm but with #update-btn (label "Update")
 * + #cancel-btn. Header title is t('value_custom_scope', { value: t('edit') }) →
 * "Edit Custom Scope". The record is loaded via GET /{module}/customscope/{id}.
 *
 * Every test depends on a real record id discovered from the list API and
 * test.skip()s cleanly when the system has no custom scopes — no false positives.
 *
 * ⚠️ MCP-UNVALIDATED — rendered header text not captured (dev server down).
 */
test.describe('Custom Scope — Edit Form (Authenticated)', () => {
  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('edit form loads at the correct URL', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No custom scopes in system — create one to enable edit tests')
    await navigateToEdit(page, id)
    await expect(page).toHaveURL(new RegExp(`/admin/access-scope/edit/${id}`))
  })

  test('record-by-id API fires and returns 200', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No custom scopes in system')

    const responsePromise = page
      .waitForResponse(
        (resp) => resp.url().includes(`${RECORD_API}/${id}`) && resp.request().method() === 'GET',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateToEdit(page, id)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page header shows the edit title', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No custom scopes in system')
    await navigateToEdit(page, id)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/Custom Scope/i)
  })

  test('update button is visible and labelled "Update"', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No custom scopes in system')
    await navigateToEdit(page, id)
    await waitForFormLoad(page)
    const updateBtn = page.locator('#update-btn')
    await expect(updateBtn).toBeVisible()
    await expect(updateBtn).toHaveText(/^\s*Update\s*$/i)
  })

  test('name field is pre-filled with the record value', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No custom scopes in system')
    await navigateToEdit(page, id)
    await waitForFormLoad(page)
    const nameInput = page.locator('#name-input input, #name-input').locator('visible=true').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).not.toHaveValue('')
  })

  // ── Navigation ──────────────────────────────────────────────────────────────

  test('cancel navigates back to the list', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No custom scopes in system')
    await navigateToEdit(page, id)
    await page.locator('#cancel-btn').click()
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1000)
    await expect(page).not.toHaveURL(/\/edit\/\d+/)
    await expect(page).toHaveURL(/\/admin\/access-scope/)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No custom scopes in system')
    await assertNoJsErrors(page, () => navigateToEdit(page, id))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Edit name + Update → change persists on reload + reflects in list
// QA: Module + asset-type selectors are disabled on edit (cannot change scope target)
// QA: A read-only scope (canEdit=false) renders all fields disabled
// QA: Edit view/update access condition → qualifications persist correctly
