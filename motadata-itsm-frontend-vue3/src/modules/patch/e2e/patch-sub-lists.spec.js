import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  AUTO_PATCH_TEST_LIST_URL,
  AUTO_PATCH_DEPLOYMENT_LIST_URL,
} from './patch.fixture'

/**
 * SUB-LIST ROUTES — Dev Owned
 *
 * The patch module hosts two CRUD sub-lists under the same route prefix:
 *   /patch/auto-patch-test               → AutoPatchTestList
 *   /patch/automatic-patch-deployment    → AutomaticPatchDeploymentList
 *
 * Each is its own FlotoCrudContainer with an "as-table" layout and a primary
 * create button. These tests pin the routes, prove the SPA paints, and
 * confirm the create buttons surface.
 */
test.describe('Patch — Sub-list: Auto Patch Test (Authenticated)', () => {
  test.describe.configure({ timeout: 180_000 })

  test.beforeEach(async ({ page }) => {
    await page.goto(AUTO_PATCH_TEST_LIST_URL, { waitUntil: 'domcontentloaded', timeout: 90000 })
    await page.waitForFunction(
      () => {
        const app = document.querySelector('#app')
        return app && app.children.length > 0 && app.innerHTML.length > 100
      },
      null,
      { timeout: 30000 }
    )
    await page.waitForTimeout(1500)
  })

  test('route lands on /patch/auto-patch-test', async ({ page }) => {
    await expect(page).toHaveURL(/\/patch\/auto-patch-test$/)
  })

  test('Create button is visible (id="create-btn")', async ({ page }) => {
    // auto-patch-test.vue:16 — `<MButton id="create-btn">`
    const createBtn = page.locator('#create-btn')
    await expect(createBtn).toBeVisible()
    await expect(createBtn).toBeEnabled()
  })

  test('page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(AUTO_PATCH_TEST_LIST_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
    })
  })
})

test.describe('Patch — Sub-list: Automatic Patch Deployment (Authenticated)', () => {
  test.describe.configure({ timeout: 180_000 })

  test.beforeEach(async ({ page }) => {
    await page.goto(AUTO_PATCH_DEPLOYMENT_LIST_URL, { waitUntil: 'domcontentloaded', timeout: 90000 })
    await page.waitForFunction(
      () => {
        const app = document.querySelector('#app')
        return app && app.children.length > 0 && app.innerHTML.length > 100
      },
      null,
      { timeout: 30000 }
    )
    await page.waitForTimeout(1500)
  })

  test('route lands on /patch/automatic-patch-deployment', async ({ page }) => {
    await expect(page).toHaveURL(/\/patch\/automatic-patch-deployment$/)
  })

  test('Create APD button is visible (id="create-auto-patch-deploy-btn")', async ({
    page,
  }) => {
    // automatic-patch-deployment/list.vue:22 — `<MButton id="create-auto-patch-deploy-btn">`
    const createBtn = page.locator('#create-auto-patch-deploy-btn')
    await expect(createBtn).toBeVisible()
    await expect(createBtn).toBeEnabled()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Auto Patch Test — full create form → APD test row appears with totals + run-times
// QA: Auto Patch Test — toggle Enable switch persists across reload
// QA: Auto Patch Test — view drawer (eye icon) opens with deployments tab populated
// QA: APD — pre-fill expiry defaults to 10 days (regression for TFS-40289)
// QA: APD — schedule/execute lifecycle moves a deployment from queued → running → completed
// QA: APD — analytics tab in view drawer renders charts for selected time window
