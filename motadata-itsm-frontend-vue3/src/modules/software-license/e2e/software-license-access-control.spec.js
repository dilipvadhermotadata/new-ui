import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs WITHOUT auth (guest project). Verifies the software-license route guards
 * redirect an unauthenticated user away from the module.
 *
 * STRONG assertions: after redirect the URL must contain /login or /support-portal
 * and must NOT remain on the protected /software-license route.
 */
test.describe('Software License — Access Control (Guest)', () => {
  test('list route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/software-license')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(2000)
    const url = page.url()
    expect(url.includes('/login') || url.includes('/support-portal')).toBeTruthy()
    expect(url).not.toMatch(/\/software-license\/?$/)
  })

  test('detail route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/software-license/1')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(2000)
    const url = page.url()
    expect(url.includes('/login') || url.includes('/support-portal')).toBeTruthy()
    expect(url).not.toContain('/software-license/1')
  })
})
