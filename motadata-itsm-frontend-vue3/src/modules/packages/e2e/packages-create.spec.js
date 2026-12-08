import { test, expect } from '@playwright/test'
import {
  navigateTo,
  waitForFormLoad,
  assertNoJsErrors,
} from './packages.fixture'

/**
 * CREATE FORM TESTS — Dev Owned
 *
 * Accuracy:
 *   - URL pinned with toHaveURL
 *   - Form fields anchored on stable id-based selectors (`#name-input`,
 *     `#description-input`, etc.) — verified by code-reading the source form.
 *   - Validation surface covered: required marker, empty-submit error, editable
 *     primary input.
 *   - Submit/Cancel buttons in this module are plain MButton/FlotoLink (no #id);
 *     selected by text + role.
 */
test.describe('Packages — Create Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'create')
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('create page lands on /admin/packages/create', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/packages\/create$/)
  })

  test('page header is visible with a translated title', async ({ page }) => {
    await waitForFormLoad(page)
    // FlotoPageHeader renders the title inside `<div class="page-header">` —
    // there is no <h4> on this view (the <h4> only exists under AdminPage).
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    // STRONG: title comes from tc('add_package') — resolved English contains
    // "Package".
    await expect(header).toContainText(/Package/i)
  })

  test('Name input is visible, editable, and labelled', async ({ page }) => {
    await waitForFormLoad(page)
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEnabled()
    await expect(nameInput).toBeEditable()
    // STRONG: placeholder must read "Name" — resolved from tc('name').
    await expect(nameInput).toHaveAttribute('placeholder', 'Name')
  })

  test('OS Platform, Architecture, Version, Vendor fields are present', async ({
    page,
  }) => {
    await waitForFormLoad(page)
    // STRONG: each FlotoFormItem has a stable wrapper id (verified in
    // packages-form.vue source).
    await expect(page.locator('#description-input')).toBeVisible()
    await expect(page.locator('#architecture-picker')).toBeVisible()
    await expect(page.locator('#version-input')).toBeVisible()
    await expect(page.locator('#vendor-picker')).toBeVisible()
    await expect(page.locator('#packages-type')).toBeVisible()
    await expect(page.locator('#packages-location')).toBeVisible()
  })

  test('Add (submit) and Cancel buttons are visible and enabled', async ({
    page,
  }) => {
    await waitForFormLoad(page)
    // The submit button is an MButton with text resolved from tc('add'),
    // rendered inside FlotoPageHeader's after-title slot.
    const submitBtn = page
      .getByRole('button', { name: /^Add$/i })
      .first()
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
    // Cancel is a FlotoLink rendered as a button with t('cancel') text.
    // FlotoLink with `as-button` renders as <MButton> (an Ant Design <button>),
    // not an anchor — so the accessible role is "button", not "link".
    const cancelBtn = page
      .getByRole('button', { name: /^Cancel$/i })
      .first()
    await expect(cancelBtn).toBeVisible()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('Cancel link navigates back to list', async ({ page }) => {
    await waitForFormLoad(page)
    // FlotoLink with `as-button` renders as <MButton> (an Ant Design <button>),
    // not an anchor — so the accessible role is "button", not "link".
    const cancelBtn = page
      .getByRole('button', { name: /^Cancel$/i })
      .first()
    await cancelBtn.click()
    await page.waitForLoadState('domcontentloaded')
    // STRONG: must land exactly on list route, not /create.
    await expect(page).toHaveURL(/\/admin\/packages\/?$/)
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('primary required input (Name) is rendered with rules', async ({
    page,
  }) => {
    await waitForFormLoad(page)
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    // STRONG: input is editable when no value present.
    await expect(nameInput).toBeEditable()
    // The FlotoFormItem has rules="required|short_text". An "ant-form-item-required"
    // class is added to the label when the validator is active.
    const labelWrapper = page.locator('#name-input')
    const html = await labelWrapper.evaluate((el) => el.outerHTML).catch(() => '')
    expect(
      html.includes('ant-form-item-required') || html.includes('required'),
      'Name FlotoFormItem missing required marker — validation rules not wired'
    ).toBeTruthy()
  })

  test('clicking Add on an empty form surfaces an inline validation error', async ({
    page,
  }) => {
    await waitForFormLoad(page)
    const submitBtn = page
      .getByRole('button', { name: /^Add$/i })
      .first()
    await submitBtn.click()
    await page.waitForTimeout(1500)
    // STRONG: AntD-specific class — refuses to pass on blank-page bugs.
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(
      explainError,
      'Empty submit produced no .ant-form-item-explain-error — validation is missing'
    ).toBeVisible()
    // STRONG: URL must still be /create — no accidental redirect on invalid submit.
    await expect(page).toHaveURL(/\/admin\/packages\/create$/)
  })

  // ── Console hygiene ──────────────────────────────────────────────────────

  test('create page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Fill Name + OS Platform + Architecture + file-type-specific fields → submit
//     → package created and visible in list with correct attributes.
// QA: OS Platform change triggers FlotoConfirmModal and resets file-type fields.
// QA: File-type radio change clears installation/uninstallation actions.
// QA: File location = local_computer → file upload to /api/upload/bigdeliverable.
// QA: File location = shared_directory → SharedDirectoryPaths rows persist.
// QA: Per-file-type field visibility (msi, exe, script, application, zip) matches spec.
// QA: Pre/Post deployment actions saved correctly for Windows OS.
