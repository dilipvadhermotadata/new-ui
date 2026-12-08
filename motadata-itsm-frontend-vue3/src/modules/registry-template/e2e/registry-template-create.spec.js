import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForFormLoad,
  skipIfGated,
} from './registry-template.fixture'

/**
 * CREATE PAGE TESTS — Dev Owned
 *
 * Pins the Registry Template create form surface:
 *   - URL is reached
 *   - Form skeleton resolves and required fields render
 *   - Add / Cancel buttons present and behave (Cancel → list)
 *   - Form validation triggers on empty submit
 *
 * Source: src/modules/registry-template/views/create.vue +
 *         src/modules/registry-template/components/form-components/registry-template-form.vue
 *
 * NOTE: the Add/Cancel buttons have no ids — selected by role+text.
 */
test.describe('Registry Template — Create Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await skipIfGated(test, page)
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('create page lands on /admin/registry-template/create', async ({
    page,
  }) => {
    await expect(page).toHaveURL(/\/admin\/registry-template\/create$/)
  })

  test('Name input (first required field) is visible and editable', async ({
    page,
  }) => {
    const name = page.locator('#name-input input').first()
    await expect(name).toBeVisible()
    await name.fill('e2e-smoke-name')
    await expect(name).toHaveValue('e2e-smoke-name')
  })

  test('primary form items render', async ({ page }) => {
    // FlotoFormItem renders the id verbatim (registry-template-form.vue:10, 24).
    await expect(page.locator('#name-input')).toBeVisible()
    await expect(page.locator('#description-input')).toBeVisible()
    // Registry items section heading (registry-template-form.vue:40) —
    // `tc('registry_item', 2)` → "Registry Items".
    await expect(
      page.getByRole('heading', { name: /Registry Item/i }).first()
    ).toBeVisible()
  })

  test('Add and Cancel buttons are visible in the page header', async ({
    page,
  }) => {
    const addBtn = page.getByRole('button', { name: /^Add$/ }).first()
    const cancelBtn = page.getByRole('link', { name: /^Cancel$/ }).first()
    await expect(addBtn).toBeVisible()
    await expect(cancelBtn).toBeVisible()
    await expect(addBtn).toBeEnabled()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('Cancel link navigates back to /admin/registry-template', async ({
    page,
  }) => {
    await page.getByRole('link', { name: /^Cancel$/ }).first().click()
    await page.waitForLoadState('domcontentloaded')
    // STRONG: must land exactly on the list root.
    await expect(page).toHaveURL(/\/admin\/registry-template\/?$/)
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('required-field markers (*) are visible on required form items', async ({
    page,
  }) => {
    // Ant Design's required asterisk renders as .ant-form-item-required.
    // Name (rules="required|short_text") and registry items (rules="required")
    // are both required (registry-template-form.vue:16, 51).
    const requiredMarkers = page.locator('.ant-form-item-required')
    expect(await requiredMarkers.count()).toBeGreaterThanOrEqual(1)
  })

  test('submitting the empty form surfaces validation errors', async ({
    page,
  }) => {
    await page.getByRole('button', { name: /^Add$/ }).first().click()
    // STRONG: at least one Ant Design validation message must appear (Name is
    // required and the form starts empty).
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(explainError).toBeVisible({ timeout: 5000 })
  })

  // ── Console hygiene ──────────────────────────────────────────────────────

  test('create page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Full create — fill Name + add a registry item → Add → redirects to list
// QA: Created template appears in the list with the correct name/description
// QA: Registry item rows — add multiple, edit key/value/type, remove
// QA: Edit flow — values pre-populate on edit, Update persists changes
// QA: short_text validation on Name rejects over-length input
