import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  ASSET_TYPES_URL,
  ASSET_GROUP_URL,
  SOFTWARE_CATEGORY_URL,
  PRODUCT_TYPE_URL,
  DISCOVERY_URL,
} from './asset-management.fixture.js'

test.describe('Asset Management — Smoke', () => {
  test('asset types page loads without JS errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, ASSET_TYPES_URL)
    })
    await expect(page).toHaveURL(/\/admin\/asset-management/)
    await expect(page.locator('#app')).not.toBeEmpty()
  })

  test('asset group page loads without JS errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, ASSET_GROUP_URL)
    })
    await expect(page).toHaveURL(/\/admin\/asset-management/)
    await expect(page.locator('#app')).not.toBeEmpty()
  })

  test('software category page loads without JS errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, SOFTWARE_CATEGORY_URL)
    })
    await expect(page).toHaveURL(/\/admin\/asset-management/)
    await expect(page.locator('#app')).not.toBeEmpty()
  })

  test('product type page loads without JS errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, PRODUCT_TYPE_URL)
    })
    await expect(page).toHaveURL(/\/admin\/asset-management/)
    await expect(page.locator('#app')).not.toBeEmpty()
  })

  test('discovery page loads without JS errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, DISCOVERY_URL)
    })
    await expect(page).toHaveURL(/\/admin\/asset-management/)
    await expect(page.locator('#app')).not.toBeEmpty()
  })

  test('browser refresh on asset types keeps user on page', async ({ page }) => {
    await navigateTo(page, ASSET_TYPES_URL)
    await page.reload()
    await page.waitForFunction(
      () => {
        const app = document.querySelector('#app')
        return app && app.innerHTML.length > 100
      },
      { timeout: 15000 }
    )
    await expect(page).toHaveURL(/\/admin\/asset-management/)
    await expect(page.locator('#app')).not.toBeEmpty()
  })

  test('browser refresh on software category keeps user on page', async ({ page }) => {
    await navigateTo(page, SOFTWARE_CATEGORY_URL)
    await page.reload()
    await page.waitForFunction(
      () => {
        const app = document.querySelector('#app')
        return app && app.innerHTML.length > 100
      },
      { timeout: 15000 }
    )
    await expect(page).toHaveURL(/\/admin\/asset-management/)
    await expect(page.locator('#app')).not.toBeEmpty()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create asset type → verify it appears in asset type list
// QA: Edit asset group → verify name change persists
// QA: Discovery settings — save config → verify persists on reload
