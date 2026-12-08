import { test, expect } from '@playwright/test'
import {
  navigateTo,
  navigateToUrl,
  assertNoJsErrors,
  waitForFormLoad,
  discoverIdFromApi,
  DETAIL_API,
  EDIT_TITLE,
  MODULE_URL,
  LIST_QUERY,
} from './print-template.fixture'

/**
 * DETAIL (EDIT) PAGE TESTS — Dev Owned
 *
 * This module has no read-only detail route; the record surface is the edit
 * form at `edit/request/:id`. We verify it loads the real record, fires the
 * detail GET, and — critically — that a non-existent id does NOT render the
 * form fields (the form is gated on `v-if="defaultTemplate.id"`).
 */
test.describe('Print Template — Detail / Edit Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let recordId = null

  test('discover record ID from list API', async ({ page }) => {
    recordId = await discoverIdFromApi(page)
    // Seed env (confirmed via MCP) has templates on the request tab, so the
    // discovered id must be a numeric string — null means the list API/DOM
    // fallback both failed, which is a real regression.
    expect(recordId, 'expected a discoverable template id from the list API').toMatch(/^\d+$/)
  })

  // ── Happy Path ──────────────────────────────────────────────────────────────

  test('edit page loads at correct URL', async ({ page }) => {
    test.skip(!recordId, 'No records in system')
    await navigateTo(page, `edit/request/${recordId}`)
    await expect(page).toHaveURL(new RegExp(`/admin/print-template/edit/request/${recordId}`))
  })

  test('edit page header shows the edit title', async ({ page }) => {
    test.skip(!recordId, 'No records in system')
    await navigateTo(page, `edit/request/${recordId}`)
    await waitForFormLoad(page)
    await expect(page.getByText(EDIT_TITLE, { exact: true }).first()).toBeVisible()
  })

  test('edit form pre-fills the record name', async ({ page }) => {
    test.skip(!recordId, 'No records in system')
    await navigateTo(page, `edit/request/${recordId}`)
    await waitForFormLoad(page)
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    // STRONG: a loaded record has a non-empty name — empty means load failed.
    await expect(nameInput).not.toHaveValue('')
  })

  test('update button is visible and labelled "Update"', async ({ page }) => {
    test.skip(!recordId, 'No records in system')
    await navigateTo(page, `edit/request/${recordId}`)
    await waitForFormLoad(page)
    const updateBtn = page.locator('#update-btn')
    await expect(updateBtn).toBeVisible()
    await expect(updateBtn).toContainText('Update')
  })

  test('back / cancel link returns to the list', async ({ page }) => {
    test.skip(!recordId, 'No records in system')
    await navigateTo(page, `edit/request/${recordId}`)
    await waitForFormLoad(page)
    await page.locator('#cancel-btn').click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/admin\/print-template\?type=request/)
  })

  // ── API Integration ─────────────────────────────────────────────────────────

  test('detail GET API call fires and returns 200', async ({ page }) => {
    test.skip(!recordId, 'No records in system')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${DETAIL_API}${recordId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page, `edit/request/${recordId}`)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!recordId, 'No records in system')
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, `edit/request/${recordId}`)
      await waitForFormLoad(page)
    })
  })

  // ── Negative / Resilience (Industry Standard) ───────────────────────────────
  // A non-existent id must NOT render the editable form. Confirmed live: the
  // GET fails, `defaultTemplate.id` stays undefined, and the `#name-input`
  // field never mounts.

  test('invalid record id does not render the editable form', async ({ page }) => {
    await navigateToUrl(
      page,
      `${MODULE_URL}/edit/request/999999999${LIST_QUERY}`
    )
    await page.waitForTimeout(4000)
    const url = page.url()
    if (!/\/999999999/.test(url)) {
      // Redirected away — acceptable.
      expect(url).not.toContain('/999999999')
      return
    }
    // Stayed on URL — the record form fields must NOT have rendered.
    const nameInput = page.locator('#name-input input').first()
    const nameVisible = await nameInput.isVisible({ timeout: 1500 }).catch(() => false)
    expect(
      nameVisible,
      'Bad-id edit page rendered the record form (name input visible)',
    ).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Edit name + Update → PATCH fires → change persists on reload
// QA: Asset-type / movement-type pickers are disabled on edit (immutable)
// QA: Rich-editor content loads the saved print format markup
// QA: Update a default template → it remains the module default
