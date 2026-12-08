import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs WITHOUT auth (guest project). Verifies route guards redirect
 * unauthenticated users away from every Knowledge route.
 *
 * The app redirects to `/login?redirectFrom=<original-path>` — the protected
 * path is intentionally echoed in the query string so the user lands back on it
 * after login. Therefore assertions are made against the URL **pathname** (where
 * the user actually landed), NOT the full URL — otherwise `redirectFrom` would
 * make a "not the knowledge route" check fail spuriously.
 *
 * STRONG assertions: landed pathname is /login (or /support-portal) AND is no
 * longer the protected /knowledge path.
 */
test.describe('Knowledge — Access Control (Guest)', () => {

  test('list route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/knowledge')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname } = new URL(page.url())
    expect(pathname.startsWith('/login') || pathname.startsWith('/support-portal')).toBeTruthy()
    expect(pathname).not.toMatch(/^\/knowledge/)
  })

  test('create route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/knowledge/create')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname } = new URL(page.url())
    expect(pathname.startsWith('/login') || pathname.startsWith('/support-portal')).toBeTruthy()
    expect(pathname).not.toMatch(/^\/knowledge/)
  })

  test('detail (read) route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/knowledge/1/read')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname } = new URL(page.url())
    expect(pathname.startsWith('/login') || pathname.startsWith('/support-portal')).toBeTruthy()
    expect(pathname).not.toMatch(/^\/knowledge/)
  })

  test('edit route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/knowledge/1/edit')
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname } = new URL(page.url())
    expect(pathname.startsWith('/login') || pathname.startsWith('/support-portal')).toBeTruthy()
    expect(pathname).not.toMatch(/^\/knowledge/)
  })
})
