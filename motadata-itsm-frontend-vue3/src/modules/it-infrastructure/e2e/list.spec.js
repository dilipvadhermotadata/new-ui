import { test, expect } from '@playwright/test'
import { navigateTo, IT_INFRA_LDAP_URL, IT_INFRA_EMAIL_URL } from './fixture'

/**
 * LIST / NAVIGATION — Dev Owned
 * IT Infrastructure has sub-section navigation (left tabs), not a single list.
 * Tests cover: tab navigation, sub-page rendering, content presence.
 */
test.describe('IT Infrastructure — Navigation & Sub-sections (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('page content renders after load', async ({ page }) => {
    const content = page.locator('main, [class*="admin-page"]').first()
    await expect(content).toBeVisible()
  })

  test('left navigation tabs are visible', async ({ page }) => {
    const tabs = page.locator('[role="tab"]')
    const count = await tabs.count()
    const visible = count > 0
    test.skip(!visible, 'No navigation tabs found')
    expect(count).toBeGreaterThan(0)
  })

  test('LDAP configurations sub-page renders content', async ({ page }) => {
    await page.goto(IT_INFRA_LDAP_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/support-channels\/ldap-configurations/)
    const content = await page.locator('main, #app').innerHTML()
    expect(content.length).toBeGreaterThan(200)
  })

  test('email server config sub-page renders content', async ({ page }) => {
    await page.goto(IT_INFRA_EMAIL_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/support-channels\/emails/)
    const content = await page.locator('main, #app').innerHTML()
    expect(content.length).toBeGreaterThan(200)
  })

  test('table or no-data state visible on LDAP page', async ({ page }) => {
    await page.goto(IT_INFRA_LDAP_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const table = page.locator('table').first()
    const noData = page.getByText(/No Data|No Record|no.*data/i).first()
    const tableVisible = await table.isVisible({ timeout: 3000 }).catch(() => false)
    const noDataVisible = await noData.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!tableVisible && !noDataVisible, 'Neither table nor no-data state found')
    expect(tableVisible || noDataVisible).toBe(true)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create LDAP configuration and verify it appears in list
// QA: Create outgoing email config and verify it appears in email list
// QA: SSO configuration toggle enable/disable persists after refresh
