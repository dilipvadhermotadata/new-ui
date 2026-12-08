import { test, expect } from '@playwright/test'
import { BASE_URL, MODULE_CONTAINER } from './user-survey-response.fixture'

/**
 * ACCESS CONTROL — Dev Owned (INVERSE guard)
 * Runs WITHOUT auth (guest project, no storageState).
 *
 * Unlike every other module, this route is intentionally PUBLIC
 * (meta.public:true, LoginLayout) — survey respondents are unauthenticated
 * users following an email link. So the contract is the OPPOSITE of a normal
 * guard: a guest must NOT be redirected to /login; the page must stay reachable.
 *
 * ACCURACY — assert on PATHNAME. We confirm the guest landed on the survey
 * route itself (not bounced to /login or /support-portal), and that real
 * content rendered for the unauthenticated visitor.
 */
function landedOn(rawUrl) {
  const { pathname } = new URL(rawUrl)
  return {
    pathname,
    redirectedToAuth:
      pathname.startsWith('/login') || pathname.startsWith('/support-portal'),
  }
}

test.describe('User Survey Response — Access Control (Guest)', () => {

  test('public route does NOT redirect an unauthenticated user', async ({ page }) => {
    await page.goto(BASE_URL)
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(1500)
    const { pathname, redirectedToAuth } = landedOn(page.url())
    // STRONG: guest must remain on the survey route, not be bounced to auth.
    expect(
      redirectedToAuth,
      `Public survey route bounced guest to ${pathname}`,
    ).toBeFalsy()
    expect(pathname).toMatch(/^\/user-survey-response/)
  })

  test('page renders content for an unauthenticated visitor', async ({ page }) => {
    await page.goto(BASE_URL)
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(2000)
    // STRONG: the page-specific container is present for a guest.
    await expect(page.locator(MODULE_CONTAINER)).toBeVisible()
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})
