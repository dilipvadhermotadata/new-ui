import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned (ticket type: change)
 *
 * Runs WITHOUT auth (guest project). Assert on PATHNAME — the guard redirects to
 * /login?redirectFrom=<path>, so the route survives in the query string.
 */
function landedOnAuthPage(rawUrl) {
  const { pathname } = new URL(rawUrl)
  return {
    pathname,
    onAuth: pathname.startsWith('/login') || pathname.includes('/support-portal'),
  }
}

test.describe('Ticket Change — Access Control (Guest)', () => {

  test('list route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/t/change')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    expect(pathname).not.toMatch(/^\/t\/change/)
  })

  test('create route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/t/change/create')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    expect(pathname).not.toMatch(/^\/t\/change/)
  })

  test('detail route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/t/change/1')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, onAuth } = landedOnAuthPage(page.url())
    expect(onAuth, `Expected an auth page, landed on ${pathname}`).toBeTruthy()
    expect(pathname).not.toMatch(/^\/t\/change/)
  })
})
