import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

test.describe('Support Portal - Announcements', () => {
  test('announcements page loads', async ({ page }) => {
    await navigateTo(page, 'announcements')
    await expect(page).toHaveURL(/\/support-portal\/announcements/)
  })

  test('announcements page renders content', async ({ page }) => {
    await navigateTo(page, 'announcements')
    // Page should have some content (announcements or empty state)
    const body = page.locator('body')
    await expect(body).not.toBeEmpty()
  })

  test('announcements page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, 'announcements')
    const unexpected = errors.filter(msg => !KNOWN_ERRORS.some(known => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})
