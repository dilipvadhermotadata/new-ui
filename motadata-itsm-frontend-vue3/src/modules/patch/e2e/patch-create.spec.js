import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForCreateFormLoad,
} from './patch.fixture'

/**
 * CREATE PAGE TESTS — Dev Owned
 *
 * Pins the Manual Patch create form surface:
 *   - URL is reached
 *   - Form skeleton resolves and required fields are visible
 *   - Submit / Cancel buttons are present and behave (cancel goes back to list)
 *   - Form validation triggers when required fields are empty
 *
 * Source: src/modules/patch/views/create.vue +
 *         src/modules/patch/components/manual-patch-form.vue
 */
test.describe('Patch — Create Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForCreateFormLoad(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('create page lands on /patch/create', async ({ page }) => {
    await expect(page).toHaveURL(/\/patch\/create$/)
  })

  test('Title input (first required field) is visible and editable', async ({
    page,
  }) => {
    const title = page.locator('#title-input input').first()
    await expect(title).toBeVisible()
    await title.fill('e2e-smoke-title')
    await expect(title).toHaveValue('e2e-smoke-title')
  })

  test('all primary required form items render', async ({ page }) => {
    // Each FlotoFormItem renders the id passed in. Pickers may render their
    // inputs inside child components, so we anchor on the FlotoFormItem
    // wrapper id and assert visibility, not a specific input descendant.
    await expect(page.locator('#title-input')).toBeVisible()
    await expect(page.locator('#description-input')).toBeVisible()
    await expect(page.locator('#category-picker')).toBeVisible()
    await expect(page.locator('#severity-picker')).toBeVisible()
    await expect(page.locator('#releaseDate-input')).toBeVisible()
    await expect(page.locator('#rebootBehaviour-picker')).toBeVisible()
    await expect(page.locator('#arch-input')).toBeVisible()
  })

  test('Create and Cancel buttons are visible in the page header', async ({
    page,
  }) => {
    const createBtn = page.locator('#create-btn')
    const cancelBtn = page.locator('#cancel-btn')
    await expect(createBtn).toBeVisible()
    await expect(cancelBtn).toBeVisible()
    await expect(createBtn).toBeEnabled()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('Cancel link navigates back to /patch', async ({ page }) => {
    await page.locator('#cancel-btn').click()
    await page.waitForLoadState('domcontentloaded')
    // STRONG: must land exactly on the list root.
    await expect(page).toHaveURL(/\/patch\/?$/)
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('required-field markers (*) are visible on required form items', async ({
    page,
  }) => {
    // Ant Design's required asterisk renders as .ant-form-item-required.
    const requiredMarkers = page.locator('.ant-form-item-required')
    // STRONG: at least the four required fields (title, category, severity,
    // releaseDate, rebootBehaviour, arch) must surface a required marker.
    expect(await requiredMarkers.count()).toBeGreaterThanOrEqual(4)
  })

  test('submitting the empty form surfaces validation errors', async ({
    page,
  }) => {
    await page.locator('#create-btn').click()
    // STRONG: at least one Ant Design validation message must appear.
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(explainError).toBeVisible({ timeout: 5000 })
  })

  // ── Console hygiene ──────────────────────────────────────────────────────

  test('create page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Full create — fill all required fields → submit → redirects to /patch/:id
// QA: Persistence — created patch appears in list with correct title/severity/release date
// QA: KB ID / Reference URL fields accept and round-trip valid input
// QA: Affected products picker — selecting OS apps persists on save
// QA: File upload — uploaded patch file is attached and downloadable
// QA: Edit flow — values pre-populate on edit, update succeeds
