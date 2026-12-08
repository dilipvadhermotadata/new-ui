import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForFormLoad,
  CONFIG_TYPE,
} from './remote-deployment.fixture'

/**
 * CREATE PAGE TESTS — Dev Owned
 *
 * Pins the Remote Deployment create form surface (for the canonical
 * patch_remote_deployment configType):
 *   - URL is reached
 *   - Form skeleton resolves and required fields render
 *   - Publish / Save-as-Draft / Cancel buttons are present and behave
 *   - Cancel navigates back to the list (preserves :configType)
 *   - Form validation triggers on empty submit
 *
 * Source: src/modules/remote-deployment/views/create.vue +
 *         src/modules/remote-deployment/components/form-components/remote-deployment-form.vue
 */
test.describe('Remote Deployment — Create Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('create page lands on /remote-deployment/<configType>/create', async ({
    page,
  }) => {
    await expect(page).toHaveURL(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/create$`)
    )
  })

  test('Name (subject) input is visible and editable', async ({ page }) => {
    // The subject field has a dynamic guid id (`subject-${guid}`), so anchor
    // on the placeholder which comes from `t('name')` → "Name" (see
    // remote-deployment-form.vue:15).
    const nameInput = page.locator('input[placeholder="Name"]').first()
    await expect(nameInput).toBeVisible()
    await nameInput.fill('e2e-smoke-name')
    await expect(nameInput).toHaveValue('e2e-smoke-name')
  })

  test('primary form items render', async ({ page }) => {
    // FlotoFormItem renders the id verbatim. Anchor on the wrapper id and
    // assert visibility — pickers may render inputs inside child components.
    // Selectors come straight from remote-deployment-form.vue.
    await expect(page.locator('#install-after-time-picker')).toBeVisible()
    await expect(page.locator('#expire-time-picker')).toBeVisible()
    await expect(page.locator('#action-radio')).toBeVisible()
    // patch-ids-input only renders for PATCH_REMOTE_DEPLOYMENT — which is the
    // configType this spec exercises (remote-deployment-form.vue:100, 113).
    await expect(page.locator('#patch-ids-input')).toBeVisible()
    await expect(page.locator('#deployment-policy-id-input')).toBeVisible()
    await expect(page.locator('#notified-technicians-picker')).toBeVisible()
  })

  test('Publish, Save-as-Draft, Cancel buttons are visible in header', async ({
    page,
  }) => {
    const publishBtn = page.locator('#publish-btn')
    const draftBtn = page.locator('#saveas-draft-btn')
    const cancelBtn = page.locator('#cancel-btn')
    await expect(publishBtn).toBeVisible()
    await expect(draftBtn).toBeVisible()
    await expect(cancelBtn).toBeVisible()
    await expect(publishBtn).toBeEnabled()
    await expect(cancelBtn).toBeEnabled()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('Cancel link navigates back to /remote-deployment/<configType>', async ({
    page,
  }) => {
    await page.locator('#cancel-btn').click()
    await page.waitForLoadState('domcontentloaded')
    // STRONG: must land exactly on the list root for the same configType.
    await expect(page).toHaveURL(
      new RegExp(`/remote-deployment/${CONFIG_TYPE}/?$`)
    )
  })

  // ── Form Validation Surface (Industry Standard) ───────────────────────────

  test('required-field markers (*) are visible on required form items', async ({
    page,
  }) => {
    // Ant Design's required asterisk renders as .ant-form-item-required.
    // remote-deployment-form.vue marks at least Name (rules="required|short_text")
    // and patch-ids-input (rules="required") as required — both are visible
    // on the default create form for patch configType.
    const requiredMarkers = page.locator('.ant-form-item-required')
    expect(await requiredMarkers.count()).toBeGreaterThanOrEqual(2)
  })

  test('submitting the empty form surfaces validation errors', async ({
    page,
  }) => {
    await page.locator('#publish-btn').click()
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
// QA: Full create — fill required fields → Publish → redirects to /remote-deployment/<configType>/:id
// QA: Save as Draft → record persists with status="Draft", appears in list
// QA: Configuration type radio toggles between Install / Uninstall and refreshes patch picker
// QA: Patch picker — search + select patches, count reflects in form
// QA: Endpoint/Computer picker — selecting computers persists on save
// QA: Deployment policy picker — selected policy applies to created deployment
// QA: Notified technicians multi-pick saves and surfaces on detail view
// QA: Retry-for-fail switch + retry count round-trip on edit
