import { test, expect } from '@playwright/test'
import { navigateTo, createButton, openCreateDrawer } from './response-template.fixture'

/**
 * RESPONSE TEMPLATE — i18n / CONTENT RENDERING (Dev Owned)
 *
 * An SPA must never render raw translation keys to users. We pin high-traffic
 * labels to their resolved text AND add a negative guard against key-like
 * strings (dotted/underscored fragments).
 *
 * MCP-UNVALIDATED text:
 *   - Create button = t('create_response_template') → "Create Response Template"
 *   - Drawer header = t('value_response_template', {value:t('create')}) → "Create Response Template"
 *   - Submit/cancel = t('create') / t('cancel')
 */
const RAW_KEY_RE = /[a-z0-9]+([._][a-z0-9]+)+/i

test.describe('Response Template — i18n / Content Rendering (Authenticated)', () => {

  test('list create button renders a translated label, not a raw key', async ({ page }) => {
    await navigateTo(page)
    const btn = createButton(page)
    await expect(btn).toBeVisible()
    await expect(btn).toContainText(/response template/i)
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Create button "${text}" looks like a raw key`).toBeFalsy()
  })

  test('list page renders a translated header, not a raw key', async ({ page }) => {
    await navigateTo(page)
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
