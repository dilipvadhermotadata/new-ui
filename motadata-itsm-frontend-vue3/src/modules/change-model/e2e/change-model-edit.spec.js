import { test, expect } from '@playwright/test'
import { navigateTo, pageHeader, assertNoJsErrors, discoverIdFromList } from './change-model.fixture'

/**
 * EDIT FORM TESTS — Dev Owned (change-model / Transition Model, type: change)
 *
 * `edit` is the record surface (there is no read-only detail). Captured:
 * header "Edit Model", Update/Cancel buttons, Name pre-filled with the record's
 * value, GET /transitionModel/<id>.
 * Read-only: never submits — settings are never updated.
 */
test.describe('Change Model — Edit Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let recordId = null

  test('discover a record id from the list', async ({ page }) => {
    recordId = await discoverIdFromList(page)
    expect(recordId, 'list had no edit link to discover a record id').toMatch(/^\d+$/)
  })

  test('edit page loads at correct URL', async ({ page }) => {
    test.skip(!recordId, 'No transition-model records for this type')
    await navigateTo(page, `edit/${recordId}`)
    await expect(page).toHaveURL(new RegExp(`/admin/change-model/change/edit/${recordId}`))
  })

  test('page header shows the edit title', async ({ page }) => {
    test.skip(!recordId, 'No transition-model records for this type')
    await navigateTo(page, `edit/${recordId}`)
    await expect(pageHeader(page)).toContainText('Edit Model')
  })

  test('Name field is pre-filled with the record value', async ({ page }) => {
    test.skip(!recordId, 'No transition-model records for this type')
    await navigateTo(page, `edit/${recordId}`)
    const nameInput = page.getByRole('textbox', { name: 'Name' }).first()
    await expect(nameInput).toBeVisible()
    // STRONG: an existing record loads a non-empty Name into the form.
    await expect(nameInput).not.toHaveValue('')
  })

  test('Update and Cancel buttons render', async ({ page }) => {
    test.skip(!recordId, 'No transition-model records for this type')
    await navigateTo(page, `edit/${recordId}`)
    await expect(page.getByRole('button', { name: 'Update', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cancel', exact: true }).first()).toBeVisible()
  })

  test('detail GET API fires and returns 200', async ({ page }) => {
    test.skip(!recordId, 'No transition-model records for this type')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`/transitionModel/${recordId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)
    await navigateTo(page, `edit/${recordId}`)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('cancel navigates back to the list', async ({ page }) => {
    test.skip(!recordId, 'No transition-model records for this type')
    await navigateTo(page, `edit/${recordId}`)
    await page.getByRole('button', { name: 'Cancel', exact: true }).first().click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/admin\/change-model\/change\/?$/)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!recordId, 'No transition-model records for this type')
    await assertNoJsErrors(page, () => navigateTo(page, `edit/${recordId}`))
  })

  // ── Negative / Resilience ─────────────────────────────────────────────────
  test('an invalid record id does not render a populated record form', async ({ page }) => {
    await page.goto('/admin/change-model/change/edit/999999999', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    await page.waitForTimeout(6000)
    const url = page.url()
    if (!/\/999999999/.test(url)) {
      // Redirected away — acceptable.
      expect(url).not.toContain('/999999999')
      return
    }
    // Stayed on URL — the Name field must NOT be populated with a real record's value.
    const nameInput = page.getByRole('textbox', { name: 'Name' }).first()
    const value = await nameInput.inputValue().catch(() => '')
    expect(value, `Bad-id edit form rendered a populated record (Name="${value}")`).toBe('')
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Edit Name/Description + Update → persists on reload
// QA: Modify the state-transition graph → persists correctly
// QA: Enable/disable a model from the edit form
