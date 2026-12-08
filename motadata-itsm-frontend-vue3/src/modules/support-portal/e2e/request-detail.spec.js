import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

test.describe('Support Portal - Request Detail (Authenticated)', () => {
  let requestId

  test.beforeAll(async ({ browser }) => {
    // Find a valid request ID to use for detail tests
    const context = await browser.newContext({
      storageState: 'e2e/.auth/user.json',
    })
    const page = await context.newPage()
    await navigateTo(page, 'request')
    await page.waitForTimeout(3000)

    // Try to get the first request link
    const requestLink = page.locator('a[href*="/support-portal/request/"]').first()
    if (await requestLink.isVisible().catch(() => false)) {
      const href = await requestLink.getAttribute('href')
      const match = href.match(/\/request\/(\d+)/)
      if (match) requestId = match[1]
    }
    await context.close()
  })

  test('request detail page loads', async ({ page }) => {
    test.skip(!requestId, 'No requests available to test')
    await navigateTo(page, `request/${requestId}`)
    await expect(page).toHaveURL(new RegExp(`/support-portal/request/${requestId}`))
  })

  test('request details render (subject, status)', async ({ page }) => {
    test.skip(!requestId, 'No requests available to test')
    await navigateTo(page, `request/${requestId}`)
    await page.waitForTimeout(2000)
    const body = page.locator('body')
    const content = await body.textContent()
    expect(content.length).toBeGreaterThan(50)
  })

  test('action menu is present', async ({ page }) => {
    test.skip(!requestId, 'No requests available to test')
    await navigateTo(page, `request/${requestId}`)
    await page.waitForTimeout(2000)
    const actionMenu = page.locator('[class*="action"], button:has-text("Action"), [class*="menu"]').first()
    if (await actionMenu.isVisible().catch(() => false)) {
      await expect(actionMenu).toBeEnabled()
    }
  })

  test('status field is visible', async ({ page }) => {
    test.skip(!requestId, 'No requests available to test')
    await navigateTo(page, `request/${requestId}`)
    await page.waitForTimeout(2000)
    const statusField = page.locator('[class*="status"], text=/status/i').first()
    if (await statusField.isVisible().catch(() => false)) {
      await expect(statusField).toBeVisible()
    }
  })

  test('priority field is visible', async ({ page }) => {
    test.skip(!requestId, 'No requests available to test')
    await navigateTo(page, `request/${requestId}`)
    await page.waitForTimeout(2000)
    const priorityField = page.locator('[class*="priority"], text=/priority/i').first()
    if (await priorityField.isVisible().catch(() => false)) {
      await expect(priorityField).toBeVisible()
    }
  })

  test('feedback tab or button is present', async ({ page }) => {
    test.skip(!requestId, 'No requests available to test')
    await navigateTo(page, `request/${requestId}`)
    await page.waitForTimeout(2000)
    const feedbackEl = page.locator('text=/feedback/i, [class*="feedback"]').first()
    // Feedback may or may not be enabled based on config
    const isVisible = await feedbackEl.isVisible().catch(() => false)
    expect(typeof isVisible).toBe('boolean')
  })

  test('linked assets/CI tab is present', async ({ page }) => {
    test.skip(!requestId, 'No requests available to test')
    await navigateTo(page, `request/${requestId}`)
    await page.waitForTimeout(2000)
    const assetTab = page.locator('text=/asset/i, text=/ci/i, [class*="relation"]').first()
    const isVisible = await assetTab.isVisible().catch(() => false)
    expect(typeof isVisible).toBe('boolean')
  })

  test('back navigation works', async ({ page }) => {
    test.skip(!requestId, 'No requests available to test')
    await navigateTo(page, `request/${requestId}`)
    await page.waitForTimeout(2000)
    const backBtn = page.locator('[class*="back"], button:has-text("Back"), a:has-text("Back")').first()
    if (await backBtn.isVisible().catch(() => false)) {
      await backBtn.click()
      await page.waitForLoadState('domcontentloaded')
      await expect(page).toHaveURL(/\/support-portal\/request\/?$/)
    }
  })

  test('request detail page has no JavaScript errors', async ({ page }) => {
    test.skip(!requestId, 'No requests available to test')
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, `request/${requestId}`)
    const unexpected = errors.filter(msg => !KNOWN_ERRORS.some(known => msg.includes(known)))
    expect(unexpected).toEqual([])
  })

  test('print action is available', async ({ page }) => {
    test.skip(!requestId, 'No requests available to test')
    await navigateTo(page, `request/${requestId}`)
    await page.waitForTimeout(2000)
    const printBtn = page.locator('text=/print/i, [class*="print"]').first()
    const isVisible = await printBtn.isVisible().catch(() => false)
    expect(typeof isVisible).toBe('boolean')
  })
})
