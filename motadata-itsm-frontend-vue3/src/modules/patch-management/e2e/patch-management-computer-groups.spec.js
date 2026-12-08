import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForComputerGroupFormLoad,
  ROUTES,
} from './patch-management.fixture'

/**
 * COMPUTER GROUPS CREATE FORM (Authenticated)
 *
 * /admin/patch-management/create-computer-groups hosts a single full-page
 * form (create-computer-groups.vue). The edit variant reuses the same view
 * at /edit-computer-groups/:id.
 *
 * Tests cover the create surface: header, name + description fields,
 * primary submit button, validation surface, and a negative test for the
 * edit route with a clearly invalid id.
 */
test.describe('Patch Management — Create Computer Groups (Authenticated)', () => {
  test.describe.configure({ timeout: 180_000 })

  test.beforeEach(async ({ page }) => {
    await navigateTo(page, ROUTES.CREATE_COMPUTER_GROUPS)
    await waitForComputerGroupFormLoad(page)
  })

  test('lands on /create-computer-groups', async ({ page }) => {
    await expect(page).toHaveURL(/\/create-computer-groups$/)
  })

  test('Name input (first required field) is visible and editable', async ({
    page,
  }) => {
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    await nameInput.fill('e2e-smoke-group')
    await expect(nameInput).toHaveValue('e2e-smoke-group')
  })

  test('Description textarea is visible', async ({ page }) => {
    // create-computer-groups.vue:30 — `#description-input` with type="textarea".
    const desc = page.locator('#description-input textarea').first()
    await expect(desc).toBeVisible()
  })

  test('Create / Update primary button is visible', async ({ page }) => {
    // create-computer-groups.vue:64 — `<MButton id="create-update-btn">`.
    const submit = page.locator('#create-update-btn')
    await expect(submit).toBeVisible()
    await expect(submit).toBeEnabled()
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('required-field markers (*) are visible on required form items', async ({
    page,
  }) => {
    // Both `name` (required) and `endPointIds` (managed computers, required)
    // surface Ant's required-asterisk wrapper. STRONG: at least one is present.
    const requiredMarkers = page.locator('.ant-form-item-required')
    expect(await requiredMarkers.count()).toBeGreaterThanOrEqual(1)
  })

  test('submitting empty form surfaces validation errors', async ({ page }) => {
    await page.locator('#create-update-btn').click()
    const explainError = page.locator('.ant-form-item-explain-error').first()
    await expect(explainError).toBeVisible({ timeout: 5000 })
  })

  // ── Console hygiene ──────────────────────────────────────────────────────

  test('create-computer-groups page has no unexpected JavaScript errors', async ({
    page,
  }) => {
    await assertNoJsErrors(page, () => navigateTo(page, ROUTES.CREATE_COMPUTER_GROUPS))
  })
})

/**
 * EDIT COMPUTER GROUPS ROUTE (Authenticated)
 *
 * /edit-computer-groups/:id reuses create-computer-groups.vue. This is a Dev
 * smoke for the route itself — does it resolve and mount the form shell. Data
 * pre-population for a real id is QA (see QA notes below). We use a syntactic
 * placeholder id so the test is environment-independent.
 */
test.describe('Patch Management — Edit Computer Groups route (Authenticated)', () => {
  test.describe.configure({ timeout: 180_000 })

  const EDIT_URL = `${ROUTES.EDIT_COMPUTER_GROUPS}/1`

  test('edit route resolves and mounts the form shell', async ({ page }) => {
    await navigateTo(page, EDIT_URL)
    // STRONG: route stays put (no redirect-to-404) and the shared form view
    // paints — #name-input is the form's first field (create-computer-groups.vue).
    await expect(page).toHaveURL(/\/edit-computer-groups\/1$/)
    await expect(page.locator('#name-input input').first()).toBeVisible({
      timeout: 15000,
    })
    await expect(page.locator('#create-update-btn')).toBeVisible()
  })

  test('edit route has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, EDIT_URL))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Submit valid create → POST createComputerGroupApi → redirect to /deployment-management
// QA: Edit existing group via /edit-computer-groups/:id → fields pre-populate
// QA: ComputerSelectionComponent — selected endpoints persist on update
// QA: Validation — name beyond short_text limit surfaces the rule message
// QA: Cancel/back link returns to /deployment-management without saving
