import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverChatFlowId,
  chatFlowDetailUrl,
  LDAP_URL,
  SCIM_URL,
  EMAIL_URL,
  AI_BOT_URL,
} from './it-infrastructure.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * One question per test: does this route EXIST and RESPOND?
 * Accuracy: toHaveURL fails on wrong route; the JS-error assertion fails on any
 *           uncaught exception; #app content uses a 500-char floor to rule out
 *           blank / error pages.
 *
 * ⚠️ MCP-UNVALIDATED — selectors/URLs derived from source, not a live snapshot.
 */
test.describe('IT-Infrastructure — Smoke (Authenticated)', () => {

  // ── LDAP configurations list ───────────────────────────────────────────────

  test('ldap list loads at correct URL', async ({ page }) => {
    await navigateTo(page, LDAP_URL)
    await expect(page).toHaveURL(/\/admin\/support-channels\/ldap-configurations/)
  })

  test('ldap list #app renders real content', async ({ page }) => {
    await navigateTo(page, LDAP_URL)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('ldap list has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, LDAP_URL))
  })

  // ── SCIM provisioning list ─────────────────────────────────────────────────

  test('scim list loads at correct URL', async ({ page }) => {
    await navigateTo(page, SCIM_URL)
    await expect(page).toHaveURL(/\/admin\/support-channels\/scim-provisioning/)
  })

  test('scim list has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, SCIM_URL))
  })

  // ── Email server config (tabbed) ───────────────────────────────────────────

  test('email config loads at correct URL', async ({ page }) => {
    await navigateTo(page, EMAIL_URL)
    await expect(page).toHaveURL(/\/admin\/support-channels\/emails/)
  })

  test('email config has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, EMAIL_URL))
  })

  // ── AI-bot chat-flow list ──────────────────────────────────────────────────

  test('ai-bot page loads at correct URL', async ({ page }) => {
    await navigateTo(page, AI_BOT_URL)
    await expect(page).toHaveURL(/\/admin\/support-channels\/ai-bot/)
  })

  // ── Chat-flow detail route ─────────────────────────────────────────────────

  test('chat-flow detail loads at correct URL', async ({ page }) => {
    const id = await discoverChatFlowId(page)
    test.skip(!id, 'No chat flows in system — create one to enable this test')
    await navigateTo(page, chatFlowDetailUrl(id))
    await expect(page).toHaveURL(new RegExp(`/ai-bot/chat-flow/${id}`))
  })

  test('chat-flow detail has no JavaScript errors', async ({ page }) => {
    const id = await discoverChatFlowId(page)
    test.skip(!id, 'No chat flows in system')
    await assertNoJsErrors(page, () => navigateTo(page, chatFlowDetailUrl(id)))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// Hard-reload each route. Catches store-hydration, route-guard, and
// bundle-splitting regressions that pure navigation tests miss.
test.describe('IT-Infrastructure — Browser refresh (Authenticated)', () => {

  test('refreshing the ldap list stays on ldap list with content', async ({ page }) => {
    await navigateTo(page, LDAP_URL)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/support-channels\/ldap-configurations/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the email config stays on email URL with content', async ({ page }) => {
    await navigateTo(page, EMAIL_URL)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/support-channels\/emails/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switching the admin left-nav node loads the correct support-channel page
// QA: Default redirect (path '') lands on ldap-configurations
// QA: hasRequestModule=false hides incoming/preference email tabs
// QA: License/permission gates which support-channel pages are reachable
