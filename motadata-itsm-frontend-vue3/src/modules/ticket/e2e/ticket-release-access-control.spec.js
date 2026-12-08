import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned (ticket type: release)
 *
 * Guest project. Assert on PATHNAME (guard redirects to /login?redirectFrom=…).
 */
function landedOnAuthPage(rawUrl) {
  const { pathname } = new URL(rawUrl)
  return {
    pathname,
    onAuth: pathname.startsWith('/login') || pathname.includes('/support-portal'),
  }
}

test.describe('Ticket Release — Access Control (Guest)', () => {

  test('list route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/t/release')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    expect(pathname).not.toMatch(/^\/t\/release/)
  })

  test('create route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/t/release/create')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    expect(pathname).not.toMatch(/^\/t\/release/)
  })

  test('detail route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/t/release/1')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    expect(pathname).not.toMatch(/^\/t\/release/)
  })
})
