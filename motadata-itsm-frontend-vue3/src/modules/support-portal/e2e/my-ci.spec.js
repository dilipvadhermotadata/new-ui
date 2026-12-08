import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

test.describe('Support Portal - My CIs (Authenticated)', () => {
  test('my CIs page loads', async ({ page }) => {
    await navigateTo(page, 'ci')
    // May redirect based on CMDB license
    const url = page.url()
    const isLoaded = /\/ci/.test(url) || /support-portal/.test(url) || /upgrade-plan/.test(url)
    expect(isLoaded).toBeTruthy()
  })

  test('CI list renders', async ({ page }) => {
    await navigateTo(page, 'ci')
    if (page.url().includes('/ci')) {
      await page.waitForTimeout(2000)
      const body = page.locator('body')
      await expect(body).not.toBeEmpty()
    }
  })

  test('my CIs page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, 'ci')
    const unexpected = errors.filter(msg => !KNOWN_ERRORS.some(known => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})
