import { test, expect } from '@playwright/test'

/**
 * AUTH GUARD TESTS — Dev Owned
 *
 * Runs WITHOUT auth (guest project — no storageState). The wizard route is
 * `meta.public: false`, so an unauthenticated visit must be redirected to the
 * login / support-portal entry point and must NOT stay on /serviceops-setup.
 *
 * STRONG assertions: URL must change away from the protected route AND land on
 * a known auth entry point.
 */
test.describe('ServiceOps Setup — Access Control (Guest)', () => {
  test('wizard route redirects unauthenticated users', async ({ page }) => {
    await page.goto('/serviceops-setup', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const url = page.url()
    // STRONG: the active PATH must no longer be the wizard. The route may still
    // appear in a `?redirectFrom=/serviceops-setup` query param — that is the
    // correct guard behavior, so we assert on pathname, not the whole URL.
    expect(new URL(url).pathname).not.toBe('/serviceops-setup')
    // ...and the user must land on a known unauthenticated entry point.
    expect(url.includes('/login') || url.includes('/support-portal')).toBeTruthy()
  })
})
