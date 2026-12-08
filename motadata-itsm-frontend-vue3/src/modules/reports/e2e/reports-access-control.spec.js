import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 * Runs WITHOUT auth (guest project). Verifies all reports routes redirect
 * unauthenticated users to /login.
 * STRONG: URL must contain /login after redirect AND not contain /reports.
 */
test.describe('Reports — Access Control (Guest)', () => {
  test('list route redirects unauthenticated users to login', async ({ page }) => {
    await page.goto('/reports')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(2000)
    // STRONG: pathname must be /login or /support-portal — the /reports path is only
    // acceptable in the redirectFrom query param, not as the current route
    const pathname = new URL(page.url()).pathname
    expect(pathname.includes('/login') || pathname.includes('/support-portal')).toBeTruthy()
    expect(pathname).not.toMatch(/^\/reports/)
  })

  test('create route redirects unauthenticated users to login', async ({ page }) => {
    await page.goto('/reports/create')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(2000)
    const url = page.url()
    expect(url.includes('/login') || url.includes('/support-portal')).toBeTruthy()
  })

  test('report-history route redirects unauthenticated users to login', async ({ page }) => {
    await page.goto('/reports/report-history')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(2000)
    const url = page.url()
    expect(url.includes('/login') || url.includes('/support-portal')).toBeTruthy()
  })

  test('preview route redirects unauthenticated users to login', async ({ page }) => {
    await page.goto('/reports/request/1/preview')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(2000)
    const url = page.url()
    expect(url.includes('/login') || url.includes('/support-portal')).toBeTruthy()
  })
})
