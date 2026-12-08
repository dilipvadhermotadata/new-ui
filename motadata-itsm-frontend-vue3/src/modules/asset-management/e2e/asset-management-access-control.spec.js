import { test, expect } from '@playwright/test'
import {
  ASSET_TYPES_URL,
  ASSET_GROUP_URL,
  SOFTWARE_CATEGORY_URL,
  DISCOVERY_URL,
} from './asset-management.fixture.js'

test.describe('Asset Management — Access Control (Guest)', () => {
  test('asset types page redirects unauthenticated user to login', async ({ page }) => {
    await page.goto(ASSET_TYPES_URL)
    await page.waitForURL(/\/login/, { timeout: 10000 })
    await expect(page).toHaveURL(/\/login/)
    await expect(page.locator('h4').filter({ hasText: /asset.type/i }).first()).not.toBeVisible()
  })

  test('asset group page redirects unauthenticated user to login', async ({ page }) => {
    await page.goto(ASSET_GROUP_URL)
    await page.waitForURL(/\/login/, { timeout: 10000 })
    await expect(page).toHaveURL(/\/login/)
  })

  test('software category page redirects unauthenticated user to login', async ({ page }) => {
    await page.goto(SOFTWARE_CATEGORY_URL)
    await page.waitForURL(/\/login/, { timeout: 10000 })
    await expect(page).toHaveURL(/\/login/)
  })

  test('discovery page redirects unauthenticated user to login', async ({ page }) => {
    await page.goto(DISCOVERY_URL)
    await page.waitForURL(/\/login/, { timeout: 10000 })
    await expect(page).toHaveURL(/\/login/)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Technician role — verify limited access on asset management settings
// QA: Admin role — verify full access to all asset management settings pages
