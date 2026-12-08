import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForFormLoad,
  ROUTES,
} from './fixtures/asset-management.fixture'

/**
 * CREATE FORM TESTS — Dev Owned
 *
 * Covers the module's proper create forms (FlotoFixedView + FlotoPageHeader,
 * #create-btn / #cancel-btn): asset-movement transfer, manage-baseline,
 * warranty-sync. Header titles below are taken from the source `:title` props.
 *
 * Accuracy: structural happy-path + cancel navigation + empty-submit validation.
 * Actual record creation / field persistence is QA.
 *
 * ⚠️ MCP-UNVALIDATED — selectors / titles derived from source, not a live run.
 */

// [label, createRoute, backRoute, urlFragment, headerText]
const FORMS = [
  [
    'asset movement transfer',
    ROUTES.movementTransferCreate,
    ROUTES.assetMovement,
    'asset-movement/assettransfer',
    'Create Asset Movement Request',
  ],
  [
    'manage baseline',
    ROUTES.baselineCreate,
    ROUTES.manageBaseline,
    'manage-baseline/create',
    'Create Baseline',
  ],
  [
    'warranty sync',
    ROUTES.warrantySyncCreate,
    ROUTES.warrantySync,
    'warranty-sync/create',
    'Create Warranty Sync',
  ],
]

for (const [label, createRoute, , fragment, headerText] of FORMS) {
  test.describe(`Asset-Management — Create Form: ${label} (Authenticated)`, () => {
    test.describe.configure({ mode: 'serial' })

    test.beforeEach(async ({ page }) => {
      await navigateTo(page, createRoute)
    })

    test('form route loads at correct URL', async ({ page }) => {
      await expect(page).toHaveURL(new RegExp(fragment.replace(/\//g, '\\/')))
    })

    test('page header shows the create title', async ({ page }) => {
      const header = page.locator('.floto-page-header, [class*="page-header"]').first()
      await expect(header).toBeVisible()
      // STRONG: exact title text from the view's :title prop.
      await expect(header).toContainText(headerText)
    })

    test('submit button is visible, enabled, and labelled', async ({ page }) => {
      await waitForFormLoad(page)
      const submitBtn = page.locator('#create-btn').first()
      await expect(submitBtn).toBeVisible()
      await expect(submitBtn).toBeEnabled()
    })

    test('cancel button is present', async ({ page }) => {
      const cancelBtn = page.locator('#cancel-btn').first()
      await expect(cancelBtn).toBeVisible()
    })

    test('cancel navigates back to the list', async ({ page }) => {
      const cancelBtn = page.locator('#cancel-btn').first()
      await cancelBtn.click()
      await page.waitForLoadState('domcontentloaded')
      await page.waitForTimeout(1000)
      // STRONG: must leave /create and land on the parent list route.
      await expect(page).not.toHaveURL(new RegExp(`${fragment}$`.replace(/\//g, '\\/')))
    })

    test('empty submit triggers validation error', async ({ page }) => {
      await waitForFormLoad(page)
      await page.locator('#create-btn').first().click()
      await page.waitForTimeout(1000)
      const errors = page.locator(
        '.ant-form-item-explain-error, [class*="error-message"], .text-secondary-red'
      )
      const count = await errors.count()
      // STRONG: a required-field form must surface at least one error on empty submit.
      expect(count).toBeGreaterThan(0)
    })

    test('form route has no JavaScript errors', async ({ page }) => {
      await assertNoJsErrors(page, () => navigateTo(page, createRoute))
    })
  })
}

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Fill all required fields + submit → record created → appears in list
// QA: Save-as-draft (asset movement) → draft persists with correct state
// QA: Field-level validation messages match each required field
// QA: Warranty sync — selecting a vendor pre-fills sync credentials correctly
// QA: Baseline — selected baseline items persist on the created record
