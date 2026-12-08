import { test, expect } from '@playwright/test'
import { navigateTo, waitForFormLoad } from './business-hours.fixture'
import { BusinessHoursListPage } from './BusinessHoursListPage'

/**
 * BUSINESS HOURS — i18n / CONTENT RENDERING (Dev Owned)
 *
 * An SPA must never render raw translation keys to users. We pin high-traffic
 * labels to their resolved text AND add a negative guard against key-like
 * strings (dotted/underscored fragments).
 *
 * MCP-UNVALIDATED: server was down + locale JSON is backend-loaded, so positive
 * assertions use tolerant matchers. The create header is
 * `t('value_business_hours', { value: t('add') })` → "Add Business Hours", so it
 * always contains the "Business Hours" token. The negative raw-key guard is the
 * real i18n-breakage detector.
 */
const RAW_KEY_RE = /[a-z0-9]+([._][a-z0-9]+)+/i

test.describe('Business Hours — i18n / Content Rendering (Authenticated)', () => {

  test('create header renders translated string, not a raw key', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // STRONG positive — composed title always contains "Business Hours".
    await expect(header).toContainText(/business hours/i)
    // STRONG negative — header text must not leak a raw i18n key.
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`,
    ).toBeFalsy()
  })

  test('create form submit + cancel buttons render translated labels', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    // Submit = t('value_business_hours', { value: t('add') }) → "Add Business Hours".
    await expect(page.locator('#add-update-btn')).toContainText(/business hours/i)
    const cancel = page.locator('#cancel-btn').first()
    await expect(cancel).toBeVisible()
    const cancelText = (await cancel.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(cancelText), `Cancel label "${cancelText}" looks like a raw key`).toBeFalsy()
  })

  test('list create button renders a translated label, not a raw key', async ({ page }) => {
    await navigateTo(page)
    const listPage = new BusinessHoursListPage(page)
    await listPage.waitForControls()
    const createBtn = listPage.createLink
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create button not visible — requires customBusinessHour license')
    // Label = t('add_business_hours'). Must contain "Business Hours", not a raw key.
    await expect(createBtn).toContainText(/business hours/i)
    const text = (await createBtn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Create button "${text}" looks like a raw key`).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL languages render with mirrored layout
// QA: Weekday names + timezone labels follow locale
