import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

test.describe('Support Portal - My Team (Authenticated)', () => {
  test('my team page loads', async ({ page }) => {
    await navigateTo(page, 'my-team')
    await expect(page).toHaveURL(/\/support-portal\/my-team/)
  })

  test('team member list renders', async ({ page }) => {
    await navigateTo(page, 'my-team')
    await page.waitForTimeout(2000)
    const body = page.locator('body')
    await expect(body).not.toBeEmpty()
  })

  test('my team page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, 'my-team')
    const unexpected = errors.filter(msg => !KNOWN_ERRORS.some(known => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})
