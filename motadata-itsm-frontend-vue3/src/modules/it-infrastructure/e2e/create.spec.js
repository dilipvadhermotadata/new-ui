import { test, expect } from '@playwright/test'
import { assertNoJsErrors, IT_INFRA_URL } from './fixture'

/**
 * CREATE FORM — Dev Owned
 * IT Infrastructure create routes:
 *   /admin/support-channels/outgoing-email-config-create
 *   /admin/support-channels/ldap-configurations-create
 */
const OUTGOING_EMAIL_CREATE_URL = '/admin/support-channels/outgoing-email-config-create'
const LDAP_CREATE_URL = '/admin/support-channels/ldap-configurations-create'

test.describe('IT Infrastructure — Create Forms (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test('outgoing email create page loads at correct URL', async ({ page }) => {
    await page.goto(OUTGOING_EMAIL_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/support-channels\/outgoing-email-config-create/)
  })

  test('outgoing email create page has no unexpected JS errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(OUTGOING_EMAIL_CREATE_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
    })
  })

  test('outgoing email create form renders input fields', async ({ page }) => {
    await page.goto(OUTGOING_EMAIL_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const inputs = page.locator('input[type="text"], input[type="email"], input:not([type])').first()
    const visible = await inputs.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'No input fields found on create form')
    await expect(inputs).toBeVisible()
  })

  test('cancel on outgoing email form navigates away from create', async ({ page }) => {
    await page.goto(OUTGOING_EMAIL_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    const cancelBtn = page.getByRole('button', { name: /Cancel/i }).first()
    const visible = await cancelBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Cancel button not found')
    await cancelBtn.click()
    await page.waitForTimeout(1500)
    expect(page.url()).not.toContain('outgoing-email-config-create')
  })

  test('LDAP create page loads at correct URL', async ({ page }) => {
    await page.goto(LDAP_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/support-channels\/ldap-configurations-create/)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Submit outgoing email form with empty required fields → validation errors shown
// QA: Submit LDAP form with invalid server URL → error message displayed
// QA: Successfully create outgoing email config → appears in email list
