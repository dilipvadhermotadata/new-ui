import { test, expect } from '@playwright/test'
import {
  navigateTo,
  waitForFormLoad,
  assertNoJsErrors,
  discoverIdFromList,
  LIST_API,
} from './business-hours.fixture'

/**
 * BUSINESS HOURS — EDIT / RECORD SURFACE TESTS (Dev Owned)
 *
 * `edit` IS the record surface — no separate read-only detail route.
 * URL: /admin/business-hours/<id>  (single param).
 * edit.vue calls getBusinessHourApi() → GET /bizHour/<id>; an invalid id
 * rejects and the guard does router.replace({ name: '404' }).
 *
 * The record id is discovered once from the list DOM and shared → serial mode.
 */
test.describe('Business Hours — Edit / Record Surface (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let recordId = null

  test('discover a record id from the list', async ({ page }) => {
    recordId = await discoverIdFromList(page)
    // null is acceptable (empty list); downstream tests skip on null.
    expect(recordId === null || /^\d+$/.test(recordId)).toBeTruthy()
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('edit page loads at the correct URL', async ({ page }) => {
    test.skip(!recordId, 'No business-hours records in system')
    await navigateTo(page, recordId)
    await expect(page).toHaveURL(new RegExp(`/admin/business-hours/${recordId}`))
  })

  test('edit header shows the edit title', async ({ page }) => {
    test.skip(!recordId, 'No business-hours records in system')
    await navigateTo(page, recordId)
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // Composed title t('value_business_hours', { value: t('edit') }) → "Edit Business Hours".
    await expect(header).toContainText(/business hours/i)
  })

  test('name field is pre-populated with the record value', async ({ page }) => {
    test.skip(!recordId, 'No business-hours records in system')
    await navigateTo(page, recordId)
    await waitForFormLoad(page)
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    // STRONG: an existing record always loads a non-empty name.
    await expect(nameInput).not.toHaveValue('')
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('record GET API call fires and returns 200', async ({ page }) => {
    test.skip(!recordId, 'No business-hours records in system')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(`${LIST_API}/${recordId}`) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page, recordId)
    const response = await responsePromise
    expect(response, 'Record GET API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!recordId, 'No business-hours records in system')
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, recordId)
      await waitForFormLoad(page)
    })
  })

  // ── Negative / Resilience (Industry Standard) ─────────────────────────────
  // An invalid id rejects the GET → guard redirects to the 404 route. The real
  // record form (#name-input) must NOT render.

  test('invalid record id does not render the edit form', async ({ page }) => {
    await page.goto('/admin/business-hours/999999999', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    await page.waitForTimeout(6000)
    const url = page.url()
    if (!/\/business-hours\/999999999/.test(url)) {
      // Redirected away (e.g. to /404) — acceptable.
      expect(url).not.toContain('/business-hours/999999999')
      return
    }
    // Stayed on URL — the real record form must NOT be present.
    const nameVisible = await page
      .locator('#name-input input')
      .first()
      .isVisible({ timeout: 1500 })
      .catch(() => false)
    expect(nameVisible, 'Bad-id edit page rendered the real record form').toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Edit name + submit → PATCH fires → value persists on reload
// QA: Change working-hour type / weekday times → changes persist
// QA: Add/remove yearly holidays + excluded times → persist correctly
// QA: Timezone change persists after save
