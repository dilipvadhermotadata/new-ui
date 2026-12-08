import { test, expect } from '@playwright/test'
import {
  navigateTo,
  waitForFormLoad,
  assertNoJsErrors,
  discoverPackageId,
  PACKAGES_API,
} from './packages.fixture'

/**
 * DETAIL / EDIT PAGE TESTS — Dev Owned
 *
 * Packages exposes the record view as the edit route /admin/packages/:id.
 * (The same view becomes read-only when `?disabled` is set.) Dev verifies:
 *   - URL pinned with toHaveURL
 *   - GET /api/deployment/packages/:id fires and returns 200
 *   - Form loads with the record's Name value populated
 *   - Update + Cancel buttons present
 *   - Invalid id triggers app-level handling (replace to /404 is expected)
 */
test.describe('Packages — Detail / Edit Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let recordId = null

  test('discover a real package id from the list API', async ({ page }) => {
    recordId = await discoverPackageId(page)
    // STRONG: id is either a numeric string OR null (empty env). Either is
    // a valid runtime state — downstream tests skip on null.
    expect(recordId === null || /^\d+$/.test(recordId)).toBeTruthy()
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('detail page lands on /admin/packages/:id', async ({ page }) => {
    test.skip(!recordId, 'No packages in this environment')
    await navigateTo(page, recordId)
    await expect(page).toHaveURL(new RegExp(`/admin/packages/${recordId}`))
  })

  test('detail page header is visible with a translated title', async ({
    page,
  }) => {
    test.skip(!recordId, 'No packages in this environment')
    await navigateTo(page, recordId)
    await waitForFormLoad(page)
    // FlotoPageHeader renders the title inside `<div class="page-header">` —
    // there is no <h4> on this view (the <h4> only exists under AdminPage).
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    // STRONG: title is t('edit_package') or t('package_details'); both contain
    // "Package".
    await expect(header).toContainText(/Package/i)
  })

  test('detail form loads with the record Name pre-filled', async ({
    page,
  }) => {
    test.skip(!recordId, 'No packages in this environment')
    await navigateTo(page, recordId)
    await waitForFormLoad(page)
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    // STRONG: edit form must have a non-empty Name value loaded from the GET.
    const value = await nameInput.inputValue()
    expect(
      value.length > 0,
      `Expected Name input to be pre-filled, got: "${value}"`
    ).toBeTruthy()
  })

  test('Update (submit) and Cancel buttons are visible', async ({ page }) => {
    test.skip(!recordId, 'No packages in this environment')
    await navigateTo(page, recordId)
    await waitForFormLoad(page)
    // Submit button text resolves to tc('update') → "Update".
    const submitBtn = page
      .getByRole('button', { name: /^Update$/i })
      .first()
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
    // FlotoLink with `as-button` renders as <MButton> (an Ant Design <button>),
    // not an anchor — so the accessible role is "button", not "link".
    const cancelBtn = page
      .getByRole('button', { name: /^Cancel$/i })
      .first()
    await expect(cancelBtn).toBeVisible()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('detail GET API call fires and returns 200', async ({ page }) => {
    test.skip(!recordId, 'No packages in this environment')
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes(`${PACKAGES_API}/${recordId}`) &&
          resp.request().method() === 'GET',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page, recordId)
    const response = await responsePromise
    // STRONG: API must fire AND succeed.
    expect(
      response,
      `GET ${PACKAGES_API}/${recordId} did not fire`
    ).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Console hygiene ──────────────────────────────────────────────────────

  test('detail page has no unexpected JavaScript errors', async ({ page }) => {
    test.skip(!recordId, 'No packages in this environment')
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, recordId)
      await waitForFormLoad(page)
    })
  })

  // ── Negative / Resilience (Industry Standard) ─────────────────────────────
  // edit.vue calls router.replace({ name: '404' }) when the GET fails, so an
  // invalid id MUST NOT render the editable Packages form.

  test('invalid record id does not render the editable Packages form', async ({
    page,
  }) => {
    await page.goto('/admin/packages/999999999', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    await page.waitForTimeout(6000)
    const url = page.url()
    if (!/\/999999999/.test(url)) {
      // (a) Redirected away to /404 or similar — acceptable.
      expect(url).not.toContain('/999999999')
      return
    }
    // (b) Stayed on the URL — Name input + Update button must NOT both be visible,
    // which would indicate the editable form rendered against a bad id.
    const nameVisible = await page
      .locator('#name-input input')
      .first()
      .isVisible({ timeout: 2000 })
      .catch(() => false)
    const updateVisible = await page
      .getByRole('button', { name: /^Update$/i })
      .first()
      .isVisible({ timeout: 2000 })
      .catch(() => false)
    expect(
      nameVisible && updateVisible,
      'Bad-id detail rendered editable form (Name input + Update both visible)'
    ).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Edit Name + save → list reflects the new Name after refresh.
// QA: Change OS Platform → FlotoConfirmModal blocks accidental loss of file-type fields.
// QA: Change file type → install/uninstall fields reset correctly.
// QA: Read-only mode (?disabled=1) hides Update/Cancel + disables all inputs.
// QA: Pre/Post-installation actions are saved and reloaded in correct order.
// QA: Shared-directory paths persist after update.
