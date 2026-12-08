import { test, expect } from '@playwright/test'
import { navigateTo, addStatusTrigger, openAddPopover } from './status.fixture'

/**
 * STATUS — i18n / CONTENT RENDERING (Dev Owned)
 *
 * An SPA must never render raw translation keys to users. We pin high-traffic
 * labels to their resolved text AND add a negative guard against key-like
 * strings (dotted/underscored fragments).
 *
 * MCP-UNVALIDATED text:
 *   - "Add Status"   = t('add_status')
 *   - Module tabs    = translated module names (Request/Problem/...)
 *   - Popover save   = t('save') / t('update')
 */
const RAW_KEY_RE = /[a-z0-9]+([._][a-z0-9]+)+/i

test.describe('Status — i18n / Content Rendering (Authenticated)', () => {

  test('"Add Status" trigger renders a translated label, not a raw key', async ({ page }) => {
    await navigateTo(page)
    const trigger = addStatusTrigger(page)
    await expect(trigger).toBeVisible()
    await expect(trigger).toContainText(/add status/i)
    const text = (await trigger.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Add trigger "${text}" looks like a raw key`).toBeFalsy()
  })

  test('module tabs render translated labels, not raw keys', async ({ page }) => {
    await navigateTo(page)
    const tabs = page.locator('.ant-tabs-tab')
    await tabs.first().waitFor({ state: 'visible', timeout: 15000 })
    const count = await tabs.count()
    expect(count, 'Expected at least one module tab').toBeGreaterThan(0)
    for (let i = 0; i < count; i++) {
      const text = (await tabs.nth(i).textContent())?.trim() || ''
      expect(text.length, 'Module tab label is empty').toBeGreaterThan(1)
      expect(RAW_KEY_RE.test(text), `Module tab "${text}" looks like a raw key`).toBeFalsy()
    }
  })

  test('add-status popover save/cancel buttons render translated labels', async ({ page }) => {
    await openAddPopover(page)
    // Save = t('save') → "Save"; Cancel = t('cancel') → "Cancel".
    await expect(page.locator('#save-btn').first()).toContainText(/save/i)
    const cancel = page.locator('#cancel-btn').first()
    await expect(cancel).toBeVisible()
    const cancelText = (await cancel.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(cancelText), `Cancel label "${cancelText}" looks like a raw key`).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → tabs + status chrome translated
// QA: RTL languages render with mirrored layout
