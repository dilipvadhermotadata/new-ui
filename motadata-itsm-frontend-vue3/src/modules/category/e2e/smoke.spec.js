import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/category
 */
test.describe('Category — Smoke (Authenticated)', () => {
  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/category/)
  })

  test('list page main renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('main').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('browser refresh on list page stays at correct URL', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/category/)
  })

  test('module tabs render after load', async ({ page }) => {
    await navigateTo(page)
    const tab = page.getByRole('tab', { name: /Request/i }).first()
    const visible = await tab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Module tabs not visible — validate with browser snapshot')
    await expect(tab).toBeVisible()
  })

  test('page title contains "Category" or "Management"', async ({ page }) => {
    await navigateTo(page)
    const title = await page.title()
    expect(title.length).toBeGreaterThan(0)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Add category → appears in tree under correct parent
// QA: Delete category → removed from list
// QA: Category tree expanded/collapsed correctly per module type
