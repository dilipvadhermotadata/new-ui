import { test, expect } from '@playwright/test'
import {
  DIGITAL_SIGNATURE_URL,
  DIGITAL_SIGNATURE_TEMPLATE_BUILDER_URL,
} from './digital-signature.fixture'

/**
 * ACCESS CONTROL — Dev Owned
 * Unauthenticated access to admin routes must redirect to /login.
 * These tests run WITHOUT storageState (guest project).
 */
test.describe('Digital Signature — Access Control (Guest)', () => {
  test('unauthenticated: /admin/organization/digital-signature redirects to login', async ({ page }) => {
    await page.goto(DIGITAL_SIGNATURE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated: template builder redirects to login', async ({ page }) => {
    await page.goto(DIGITAL_SIGNATURE_TEMPLATE_BUILDER_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated: no digital-signature content is shown', async ({ page }) => {
    await page.goto(DIGITAL_SIGNATURE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1000)
    const heading = page.locator('h4').filter({ hasText: /Digital Signature/i })
    await expect(heading).not.toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: User without digital_signature permission → page not accessible from admin menu
// QA: User with provider.manage only → Templates tab hidden
// QA: User with template.manage only → Provider tab hidden
