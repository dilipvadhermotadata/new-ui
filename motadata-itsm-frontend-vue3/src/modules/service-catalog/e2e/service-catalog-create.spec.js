import { test, expect } from '@playwright/test'
import { navigateTo, pageHeader, assertNoJsErrors } from './service-catalog.fixture'

/**
 * CREATE FORM TESTS — Dev Owned (service-catalog)
 *
 * Captured: header "Create Service", Service Name input (placeholder
 * "Service Name"), Create/Cancel buttons.
 * Read-only: never submits valid data — no service is created.
 */
test.describe('Service Catalog — Create Form (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, 'create')
  })

  test('create form loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/service-catalog\/create/)
  })

  test('page header shows the create title', async ({ page }) => {
    await expect(pageHeader(page)).toContainText('Create Service')
  })

  test('Service Name field renders and is editable', async ({ page }) => {
    const nameInput = page.getByPlaceholder(/Service Name/i).first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
  })

  test('Create and Cancel buttons render', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Create', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cancel', exact: true }).first()).toBeVisible()
  })

  test('cancel navigates back to the list', async ({ page }) => {
    await page.getByRole('button', { name: 'Cancel', exact: true }).first().click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/service-catalog\/?$/)
  })

  // ── Form Validation Surface ────────────────────────────────────────────────
  // NOTE: this form surfaces required-field validation as a toast NOTIFICATION
  // (e.g. "Subject can not be blank."), NOT an inline .ant-form-item-explain-error
  // (verified live). We assert the notification + that we stay on /create.
  test('empty submit surfaces a validation notification and stays on /create', async ({ page }) => {
    await page.getByRole('button', { name: 'Create', exact: true }).first().click()
    await page.waitForTimeout(1500)
    const notice = page
      .locator('.ant-notification-notice, .ant-message-notice, .ant-message-custom-content')
      .filter({ hasText: /blank|required|cannot|can not|mandatory/i })
      .first()
    await expect(
      notice,
      'Empty submit produced no validation notification — validation is missing'
    ).toBeVisible()
    await expect(page).toHaveURL(/\/service-catalog\/create/)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill name + category + form builder + submit → service created → in list
// QA: Service catalog form-builder field configuration
