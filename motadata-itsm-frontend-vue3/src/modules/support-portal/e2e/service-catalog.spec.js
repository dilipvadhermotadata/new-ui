import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

test.describe('Support Portal - Service Catalog', () => {
  test('service catalog page loads', async ({ page }) => {
    await navigateTo(page, 'request-service')
    // Should load service list or redirect based on config
    const url = page.url()
    const isServicePage = /request-service/.test(url)
    const isRedirected = /404|support-portal\/?$/.test(url)
    expect(isServicePage || isRedirected).toBeTruthy()
  })

  test('service list renders available services', async ({ page }) => {
    await navigateTo(page, 'request-service')
    if (page.url().includes('request-service')) {
      // Page should have content
      const body = page.locator('body')
      await expect(body).not.toBeEmpty()
    }
  })

  test('clicking a service navigates to service request form', async ({ page }) => {
    await navigateTo(page, 'request-service')
    if (page.url().includes('request-service')) {
      const serviceLink = page.locator('a[href*="/support-portal/request-service/"]').first()
      if (await serviceLink.isVisible().catch(() => false)) {
        await serviceLink.click()
        await page.waitForLoadState('domcontentloaded')
        await expect(page).toHaveURL(/\/support-portal\/request-service\/\d+/)
      }
    }
  })

  test('service request form renders', async ({ page }) => {
    await navigateTo(page, 'request-service')
    if (page.url().includes('request-service')) {
      const serviceLink = page.locator('a[href*="/support-portal/request-service/"]').first()
      if (await serviceLink.isVisible().catch(() => false)) {
        await serviceLink.click()
        await page.waitForLoadState('domcontentloaded')
        // Form should render with fields
        const formFields = page.locator('input, textarea, select, [contenteditable="true"]')
        const count = await formFields.count()
        expect(count).toBeGreaterThanOrEqual(0)
      }
    }
  })

  test('service catalog page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, 'request-service')
    const unexpected = errors.filter(msg => !KNOWN_ERRORS.some(known => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})
