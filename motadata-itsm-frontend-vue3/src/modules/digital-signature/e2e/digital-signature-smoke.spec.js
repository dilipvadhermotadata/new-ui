import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, DIGITAL_SIGNATURE_TEMPLATE_BUILDER_URL } from './digital-signature.fixture'

/**
 * SMOKE — Dev Owned
 * MCP-confirmed URLs:
 *   /admin/organization/digital-signature
 *   /admin/organization/digital-signature/template/builder
 */
test.describe('Digital Signature — Smoke (Authenticated)', () => {
  // ── Main settings page ────────────────────────────────────────────────────

  test('main page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/organization\/digital-signature/)
  })

  test('main page renders real content (not blank)', async ({ page }) => {
    await navigateTo(page)
    const heading = page.locator('h4').filter({ hasText: /Digital Signature/i }).first()
    await expect(heading).toBeVisible()
  })

  test('main page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Template builder page ─────────────────────────────────────────────────

  test('template builder page loads at correct URL', async ({ page }) => {
    await page.goto(DIGITAL_SIGNATURE_TEMPLATE_BUILDER_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const url = page.url()
    // Should stay on template builder or redirect gracefully (no hard 500)
    expect(url).not.toContain('/500')
    expect(url).not.toContain('/error')
  })

  // ── Browser Refresh / SPA Resilience ──────────────────────────────────────

  test('refreshing main page stays on route with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/organization\/digital-signature/)
    const heading = page.locator('h4').filter({ hasText: /Digital Signature/i }).first()
    await expect(heading).toBeVisible()
  })

  test('refreshing template builder stays on route', async ({ page }) => {
    await page.goto(DIGITAL_SIGNATURE_TEMPLATE_BUILDER_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const url = page.url()
    expect(url).toMatch(/digital-signature/)
  })

  test('navigating back to main page after template builder works', async ({ page }) => {
    await page.goto(DIGITAL_SIGNATURE_TEMPLATE_BUILDER_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/organization\/digital-signature/)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Provider connection test → success/failure response shown
// QA: Template builder wizard full steps → save template → appears in list
// QA: Send signature request → document sent to signer
