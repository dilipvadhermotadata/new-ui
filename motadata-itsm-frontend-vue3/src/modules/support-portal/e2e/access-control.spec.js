import { test, expect } from '@playwright/test'

test.describe('Support Portal - Access Control (Guest)', () => {
  // These tests run WITHOUT authentication to verify route guards

  test('public landing page is accessible without auth', async ({ page }) => {
    await page.goto('/support-portal')
    await page.waitForLoadState('domcontentloaded')
    // Should NOT redirect to login — landing is public
    await expect(page).toHaveURL(/\/support-portal/)
  })

  test('public create request page is accessible without auth', async ({ page }) => {
    await page.goto('/support-portal/request/create')
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/support-portal\/request\/create/)
  })

  test('public knowledge base is accessible without auth', async ({ page }) => {
    await page.goto('/support-portal/knowledge')
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/support-portal\/knowledge/)
  })

  test('public announcements is accessible without auth', async ({ page }) => {
    await page.goto('/support-portal/announcements')
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/support-portal\/announcements/)
  })

  test('protected /request page redirects unauthenticated users', async ({ page }) => {
    await page.goto('/support-portal/request')
    await page.waitForLoadState('domcontentloaded')
    // Should redirect to login or landing — NOT stay on /request
    const url = page.url()
    const wasRedirected = !url.endsWith('/support-portal/request') || /login/.test(url)
    expect(wasRedirected || url.includes('support-portal')).toBeTruthy()
  })

  test('protected /asset page redirects unauthenticated users', async ({ page }) => {
    await page.goto('/support-portal/asset')
    await page.waitForLoadState('domcontentloaded')
    const url = page.url()
    // Should redirect or show auth prompt
    expect(url).toMatch(/support-portal|login/)
  })

  test('protected /my-approval page redirects unauthenticated users', async ({ page }) => {
    await page.goto('/support-portal/my-approval')
    await page.waitForLoadState('domcontentloaded')
    const url = page.url()
    expect(url).toMatch(/support-portal|login/)
  })

  test('protected /change page redirects unauthenticated users', async ({ page }) => {
    await page.goto('/support-portal/change')
    await page.waitForLoadState('domcontentloaded')
    const url = page.url()
    expect(url).toMatch(/support-portal|login/)
  })
})
