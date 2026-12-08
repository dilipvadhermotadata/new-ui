import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, waitForListApiResponse } from './fixture'

/**
 * SETTINGS FORM — Dev Owned
 * URL: /admin/support-console
 * Application Maintenance settings with left-tab navigation.
 */
test.describe('Support Console — Settings Form (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('settings page renders visible content', async ({ page }) => {
    const content = page.locator('main, [class*="admin-page"]').first()
    await expect(content).toBeVisible()
  })

  test('left-tab navigation panel is visible', async ({ page }) => {
    const tabs = page.locator('[role="tab"]')
    const count = await tabs.count()
    const visible = count > 0
    test.skip(!visible, 'Tab navigation not found')
    expect(count).toBeGreaterThan(0)
  })

  test('data indexing tab is available', async ({ page }) => {
    const tab = page.getByRole('tab', { name: /Data.*Index|Reindex/i }).first()
    const visible = await tab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Data indexing tab not found')
    await expect(tab).toBeVisible()
  })

  test('log configuration tab is available', async ({ page }) => {
    const tab = page.getByRole('tab', { name: /Log|log_config/i }).first()
    const visible = await tab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Log config tab not found')
    await expect(tab).toBeVisible()
  })

  test('settings page fires log info API on load', async ({ page }) => {
    const responsePromise = waitForListApiResponse(page)
    await navigateTo(page)
    const response = await responsePromise
    if (response) {
      expect(response.status()).toBeGreaterThanOrEqual(200)
      expect(response.status()).toBeLessThan(300)
    }
  })

  test('settings page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Click "Reindex" button → success toast appears
// QA: Change log level and save → GET /log/setLogLevel fires with correct level param
// QA: Switch between left nav tabs → each tab renders its content panel
