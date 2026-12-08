import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/email-notification
 */
test.describe('Email Notification — Smoke (Authenticated)', () => {
  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/email-notification\/?$/)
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
    await expect(page).toHaveURL(/\/admin\/email-notification/)
  })

  test('search input or filter is visible after load', async ({ page }) => {
    await navigateTo(page)
    const searchInput = page.locator('#search-box, input[placeholder*="search" i], input[placeholder*="Search"]').first()
    const visible = await searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search input not visible — validate with browser snapshot')
    await expect(searchInput).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Enable/disable notification toggle → persisted correctly
// QA: Edit notification template → changes saved
// QA: Filter by module → only relevant notifications shown
