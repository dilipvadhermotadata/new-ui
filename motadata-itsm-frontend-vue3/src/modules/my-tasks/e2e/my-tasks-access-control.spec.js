import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs WITHOUT auth (guest project). Verifies route guards redirect
 * unauthenticated users away from /my-tasks/* routes.
 *
 * Like /t/* the guard redirects to /login?redirectFrom=<original-path>
 * — so we compare the PATHNAME, not the full URL (which may carry the
 * original path in its query string).
 */
function pathnameOf(urlStr) {
  return new URL(urlStr).pathname
}

test.describe('My-Tasks - Access Control (Guest)', () => {

  test('list redirects unauthenticated users', async ({ page }) => {
    await page.goto('/my-tasks', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(3000)
    const url = page.url()
    expect(url.includes('/login') || url.includes('/support-portal')).toBeTruthy()
    expect(pathnameOf(url)).not.toMatch(/^\/my-tasks\/?$/)
  })

  test('create redirects unauthenticated users', async ({ page }) => {
    await page.goto('/my-tasks/create', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(3000)
    const url = page.url()
    expect(url.includes('/login') || url.includes('/support-portal')).toBeTruthy()
    expect(pathnameOf(url)).not.toBe('/my-tasks/create')
  })

  test('edit redirects unauthenticated users', async ({ page }) => {
    await page.goto('/my-tasks/edit/1', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(3000)
    const url = page.url()
    expect(url.includes('/login') || url.includes('/support-portal')).toBeTruthy()
    expect(pathnameOf(url)).not.toMatch(/^\/my-tasks\/edit\/\d+$/)
  })

  test('detail redirects unauthenticated users', async ({ page }) => {
    await page.goto('/my-tasks/1', { waitUntil: 'domcontentloaded', timeout: 45000 })
    // Detail route bundle is bigger (includes DetailView + task components);
    // give the SPA guard extra time before checking the URL.
    await page.waitForTimeout(4000)
    const url = page.url()
    expect(url.includes('/login') || url.includes('/support-portal')).toBeTruthy()
    expect(pathnameOf(url)).not.toMatch(/^\/my-tasks\/\d+$/)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: CXO user signed in → /my-tasks redirects to /404
// QA: User with no task-permission on any module → /404
// QA: License lacks TASK module → redirects to /upgrade-plan
// QA: Project-requester license — sees a restricted set of search params
