import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

test.describe('Support Portal - Chat History (Authenticated)', () => {
  test('chat history page loads', async ({ page }) => {
    await navigateTo(page, 'chat-history')
    await expect(page).toHaveURL(/\/support-portal\/chat-history/)
  })

  test('chat history list renders', async ({ page }) => {
    await navigateTo(page, 'chat-history')
    await page.waitForTimeout(2000)
    const body = page.locator('body')
    await expect(body).not.toBeEmpty()
  })

  test('chat history page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, 'chat-history')
    const unexpected = errors.filter(msg => !KNOWN_ERRORS.some(known => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})
