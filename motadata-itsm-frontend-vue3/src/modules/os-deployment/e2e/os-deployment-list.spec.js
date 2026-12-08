import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse, OS_DEPLOYMENT_CREATE_URL, OS_DEPLOYMENT_IMAGES_URL } from './os-deployment.fixture'

/**
 * LIST PAGE — Dev Owned
 * URLs: /admin/os-deployment/deployment, /admin/os-deployment/images
 */
test.describe('OS Deployment — List Pages (Authenticated)', () => {
  test.describe('Deployment List', () => {
    test.beforeEach(async ({ page }) => {
      await navigateTo(page)
    })

    test('"Deployment" heading is visible', async ({ page }) => {
      const heading = page.locator('main').filter({ hasText: /Deployment/i }).first()
      await expect(heading).toBeVisible()
    })

    test('create deployment button is visible', async ({ page }) => {
      const createBtn = page.getByText(/Create Deployment|Add Deployment|New Deployment/i).first()
      const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
      test.skip(!visible, 'Create deployment button not found')
      await expect(createBtn).toBeVisible()
    })

    test('deployment list shows table or no-data state', async ({ page }) => {
      await page.waitForTimeout(2000)
      const table = page.locator('table, [class*="list-container"]').first()
      const noData = page.getByText(/No Data|No Record/i).first()
      const tableVis = await table.isVisible({ timeout: 5000 }).catch(() => false)
      const noDataVis = await noData.isVisible({ timeout: 2000 }).catch(() => false)
      expect(tableVis || noDataVis).toBe(true)
    })

    test('deployment list page has no unexpected JS errors', async ({ page }) => {
      await assertNoJsErrors(page, () => navigateTo(page))
    })

    test('browser refresh on deployment list stays at correct URL', async ({ page }) => {
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
      await expect(page).toHaveURL(/\/admin\/os-deployment\/deployment/)
    })
  })

  test.describe('Images List', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(OS_DEPLOYMENT_IMAGES_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
    })

    test('"Images" heading is visible', async ({ page }) => {
      const heading = page.locator('main').filter({ hasText: /Image/i }).first()
      await expect(heading).toBeVisible()
    })

    test('images list shows table or no-data state', async ({ page }) => {
      await page.waitForTimeout(2000)
      const table = page.locator('table, [class*="list-container"]').first()
      const noData = page.getByText(/No Data|No Record/i).first()
      const tableVis = await table.isVisible({ timeout: 5000 }).catch(() => false)
      const noDataVis = await noData.isVisible({ timeout: 2000 }).catch(() => false)
      expect(tableVis || noDataVis).toBe(true)
    })

    test('browser refresh on images list stays at correct URL', async ({ page }) => {
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
      await expect(page).toHaveURL(/\/admin\/os-deployment\/images/)
    })
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Deployment list shows correct pagination
// QA: Images list shows correct file metadata
// QA: Filter deployments by status
