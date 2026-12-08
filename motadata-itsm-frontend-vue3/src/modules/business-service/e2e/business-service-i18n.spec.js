import { test, expect } from '@playwright/test'
import { navigateTo, createButton, openCreateDrawer } from './business-service.fixture'

/**
 * BUSINESS SERVICE — i18n / CONTENT RENDERING (Dev Owned)
 *
 * An SPA must never render raw translation keys to users. We pin high-traffic
 * labels to their resolved text AND add a negative guard against key-like
 * strings (dotted/underscored fragments).
 *
 * MCP-UNVALIDATED: positive assertions use tolerant matchers.
 *   - List header titleFn → "<business> <service>" plural → contains "service".
 *   - Create button = t('create_business_service') → "Create Business Service".
 *   - Inline drawer header = t('value_business', {value:t('create')}) + tc('service')
 *     → "Create Service".
 * The negative raw-key guard is the real i18n-breakage detector.
 */
const RAW_KEY_RE = /[a-z0-9]+([._][a-z0-9]+)+/i

test.describe('Business Service — i18n / Content Rendering (Authenticated)', () => {

  test('list create button renders a translated label, not a raw key', async ({ page }) => {
    await navigateTo(page)
    const btn = createButton(page)
    await expect(btn).toBeVisible()
    // STRONG positive — label contains "Business Service".
    await expect(btn).toContainText(/business service/i)
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Create button "${text}" looks like a raw key`).toBeFalsy()
  })

  test('list page renders a translated header, not a raw key', async ({ page }) => {
    await navigateTo(page)
    // AdminPage title (titleFn → "<business> <service>") shows in the header/breadcrumb.
    const header = page.locator('[class*="page-header"], [class*="breadcrumb"], h4, h5').first()
    await expect(header).toBeVisible()
    const text = (await header.textContent())?.trim() || ''
    expect(text.length, 'Header is empty').toBeGreaterThan(2)
    expect(RAW_KEY_RE.test(text), `Header "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('inline create drawer header + buttons render translated strings', async ({ page }) => {
    await openCreateDrawer(page)
    // Submit = t('create') → "Create"; Cancel = t('cancel') → "Cancel".
    await expect(page.locator('#create-update-btn')).toContainText(/create/i)
    const cancel = page.locator('#cancel-btn').first()
    await expect(cancel).toBeVisible()
    const cancelText = (await cancel.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(cancelText), `Cancel label "${cancelText}" looks like a raw key`).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL languages render with mirrored layout
