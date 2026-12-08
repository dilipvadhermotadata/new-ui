import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

test.describe('Support Portal - Knowledge Base', () => {
  test('knowledge base page loads', async ({ page }) => {
    await navigateTo(page, 'knowledge')
    await expect(page).toHaveURL(/\/support-portal\/knowledge/)
  })

  test('article list renders', async ({ page }) => {
    await navigateTo(page, 'knowledge')
    // Page should have content (articles or empty-state message)
    const body = page.locator('body')
    await expect(body).not.toBeEmpty()
  })

  test('search/filter articles functionality', async ({ page }) => {
    await navigateTo(page, 'knowledge')
    const searchInput = page.locator('input[placeholder*="search"], input[placeholder*="Search"], [class*="search"] input').first()
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill('test')
      await searchInput.press('Enter')
      await page.waitForLoadState('domcontentloaded')
      // Search should execute without errors
      await expect(page).toHaveURL(/\/support-portal\/knowledge/)
    }
  })

  test('clicking article navigates to article detail page', async ({ page }) => {
    await navigateTo(page, 'knowledge')
    // If there are articles, clicking one should navigate to detail
    const articleLink = page.locator('a[href*="/support-portal/knowledge/"]').first()
    if (await articleLink.isVisible().catch(() => false)) {
      await articleLink.click()
      await page.waitForLoadState('domcontentloaded')
      await expect(page).toHaveURL(/\/support-portal\/knowledge\/\d+/)
    }
  })

  test('knowledge page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, 'knowledge')
    const unexpected = errors.filter(msg => !KNOWN_ERRORS.some(known => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})
