import { test, expect } from '@playwright/test'
import {
  navigateTo,
  waitForFormLoad,
  assertNoJsErrors,
  discoverEditPathFromList,
  RECORD_API,
} from './sla.fixture'

/**
 * SLA — EDIT / RECORD SURFACE TESTS (Dev Owned)
 *
 * `edit` IS the record surface — there is no separate read-only detail route.
 * URL: /admin/sla/<moduleName>/<id>  (two route params).
 * The view (edit.vue) calls getSlaApi() → GET <moduleName>/slapolicy/<id>; an
 * invalid id rejects and the guard does router.replace({ name: '404' }).
 *
 * IMPORTANT: the edit path (`<moduleName>/<id>`) is discovered once from the
 * list DOM and shared across tests — hence serial mode.
 */
test.describe('SLA — Edit / Record Surface (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let editPath = null

  test('discover an edit path from the list', async ({ page }) => {
    editPath = await discoverEditPathFromList(page)
    // null is acceptable (empty list); downstream tests skip on null.
    expect(editPath === null || /^[a-z_]+\/\d+$/i.test(editPath)).toBeTruthy()
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('edit page loads at the correct URL', async ({ page }) => {
    test.skip(!editPath, 'No SLA records in system')
    await navigateTo(page, editPath)
    await expect(page).toHaveURL(new RegExp(`/admin/sla/${editPath}`))
  })

  test('edit header shows the edit title', async ({ page }) => {
    test.skip(!editPath, 'No SLA records in system')
    await navigateTo(page, editPath)
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // Composed title t('value_sla', { value: t('edit') }) → "Edit SLA".
    await expect(header).toContainText(/SLA/i)
  })

  test('name field is pre-populated with the record value', async ({ page }) => {
    test.skip(!editPath, 'No SLA records in system')
    await navigateTo(page, editPath)
    await waitForFormLoad(page)
    const nameInput = page.locator('#sla-name-input input').first()
    await expect(nameInput).toBeVisible()
    // STRONG: an existing record always loads a non-empty name.
    await expect(nameInput).not.toHaveValue('')
  })

  test('update button is visible and correctly labelled', async ({ page }) => {
    test.skip(!editPath, 'No SLA records in system')
    await navigateTo(page, editPath)
    await waitForFormLoad(page)
    const submitBtn = page.locator('#create-update-sla-btn').first()
    await expect(submitBtn).toBeVisible()
    // Edit surface label = t('update') → "Update".
    await expect(submitBtn).toContainText(/update/i)
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('record GET API call fires and returns 200', async ({ page }) => {
    test.skip(!editPath, 'No SLA records in system')
    const id = editPath.split('/')[1]
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${RECORD_API}${id}`) && resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page, editPath)
    const response = await responsePromise
    expect(response, 'Record GET API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!editPath, 'No SLA records in system')
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, editPath)
      await waitForFormLoad(page)
    })
  })

  // ── Negative / Resilience (Industry Standard) ─────────────────────────────
  // An invalid id rejects the GET → guard redirects to the 404 route. The real
  // record form (#sla-name-input) must NOT render.

  test('invalid record id does not render the edit form', async ({ page }) => {
    await page.goto('/admin/sla/request/999999999', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    await page.waitForTimeout(6000)
    const url = page.url()
    if (!/\/request\/999999999/.test(url)) {
      // Redirected away (e.g. to /404) — acceptable.
      expect(url).not.toContain('/request/999999999')
      return
    }
    // Stayed on URL — the real record form must NOT be present.
    const nameVisible = await page
      .locator('#sla-name-input input')
      .first()
      .isVisible({ timeout: 1500 })
      .catch(() => false)
    expect(nameVisible, 'Bad-id edit page rendered the real record form').toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Edit name + confirm update modal → PATCH fires → value persists on reload
// QA: SLA type / module radios are correctly disabled on the edit surface
// QA: Modify escalation/penalty/OLA rows → changes persist
// QA: Relation drawer + audit history show correct linked data
// QA: Confirm-update modal cancel → no PATCH sent
