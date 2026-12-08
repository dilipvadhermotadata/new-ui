import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  OS_DEPLOYMENT_URL,
  OS_DEPLOYMENT_CREATE_URL,
  OS_DEPLOYMENT_IMAGES_URL,
} from './os-deployment.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/os-deployment
 */
test.describe('OS Deployment — Smoke (Authenticated)', () => {
  test('deployment list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/os-deployment\/deployment/)
  })

  test('deployment list page main renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('main').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('deployment list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('browser refresh on deployment list stays at correct URL', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/os-deployment\/deployment/)
  })

  test('deployment create page loads at correct URL', async ({ page }) => {
    await page.goto(OS_DEPLOYMENT_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main', { timeout: 20000 })
    await expect(page).toHaveURL(/\/admin\/os-deployment\/deployment\/create/)
  })

  test('images list page loads at correct URL', async ({ page }) => {
    await page.goto(OS_DEPLOYMENT_IMAGES_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main', { timeout: 20000 })
    await expect(page).toHaveURL(/\/admin\/os-deployment\/images/)
  })

  test('images list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(OS_DEPLOYMENT_IMAGES_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
    })
  })

  test('browser refresh on images list stays at correct URL', async ({ page }) => {
    await page.goto(OS_DEPLOYMENT_IMAGES_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/os-deployment\/images/)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create deployment → verify appears in deployment list
// QA: Upload OS image → verify appears in images list
// QA: Delete deployment → confirmation + removed from list
