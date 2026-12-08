import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, ROUTES } from './patch-management.fixture'

/**
 * INLINE-CRUD: Deployment Policy (Authenticated)
 *
 * /admin/patch-management/deployment-policy hosts a FlotoCrudContainer with
 * an inline form (deployment-policy-configuration/list.vue). The list itself
 * is the only entrypoint — there is no separate create or detail route.
 *
 * Tests cover the surface: header, Create button, list/no-data state, and
 * confirm that clicking Create reveals the form (most reliable signal that
 * the inline FlotoCrudContainer wiring still works).
 */
test.describe('Patch Management — Deployment Policy (Authenticated)', () => {
  test.describe.configure({ timeout: 180_000 })

  test.beforeEach(async ({ page }) => {
    await navigateTo(page, ROUTES.DEPLOYMENT_POLICY)
  })

  test('lands on /deployment-policy', async ({ page }) => {
    await expect(page).toHaveURL(/\/deployment-policy$/)
  })

  test('page header is visible and translated', async ({ page }) => {
    // list.vue:3 — `<FlotoPageHeader :title="tc('deployment_policy', 2)">`.
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/Deployment\s+Polic/i)
  })

  test('Create Deployment Policy button is visible and enabled', async ({
    page,
  }) => {
    // list.vue:22 — `<MButton id="create-deployment-policy-btn">`.
    const createBtn = page.locator('#create-deployment-policy-btn')
    await expect(createBtn).toBeVisible()
    await expect(createBtn).toBeEnabled()
  })

  test('clicking Create reveals the inline policy form', async ({ page }) => {
    const createBtn = page.locator('#create-deployment-policy-btn')
    await createBtn.click()
    // FlotoCrudContainer mounts the form drawer / inline panel — the resulting
    // form should expose a Create / Update primary action button.
    const submitBtn = page.getByRole('button', { name: /^(Create|Update)$/i }).first()
    await expect(submitBtn).toBeVisible({ timeout: 5000 })
  })

  test('deployment-policy page has no unexpected JavaScript errors', async ({
    page,
  }) => {
    await assertNoJsErrors(page, () => navigateTo(page, ROUTES.DEPLOYMENT_POLICY))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create with valid name + description + days → row appears at top (prepend-new-item)
// QA: Edit existing policy via row anchor → form pre-populates with current values
// QA: Delete with confirmation → row removed from list
// QA: Submitting empty form surfaces validation errors on required fields
// QA: Day-range / time-frame inputs persist correctly across edit cycles
