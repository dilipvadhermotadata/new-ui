import { test, expect } from '@playwright/test'
import { navigateTo, addCategoryButton, openAddDrawer } from './category.fixture'

/**
 * CATEGORY — i18n / CONTENT RENDERING (Dev Owned)
 *
 * An SPA must never render raw translation keys to users. We pin high-traffic
 * labels to their resolved text AND add a negative guard against key-like
 * strings (dotted/underscored fragments).
 *
 * MCP-UNVALIDATED text:
 *   - "Add Category"  = t('add_category')
 *   - Module tabs     = translated module names (Request/Problem/...)
 *   - Drawer header   = t('add_category') → "Add Category"
 */
const RAW_KEY_RE = /[a-z0-9]+([._][a-z0-9]+)+/i

test.describe('Category — i18n / Content Rendering (Authenticated)', () => {

  test('"Add Category" link renders a translated label, not a raw key', async ({ page }) => {
    await navigateTo(page)
    const btn = addCategoryButton(page)
    await expect(btn).toBeVisible()
    await expect(btn).toContainText(/add category/i)
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Add link "${text}" looks like a raw key`).toBeFalsy()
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

  test('inline add drawer header renders "Add Category", not a raw key', async ({ page }) => {
    await openAddDrawer(page)
    const header = page.locator('.ant-drawer-title, .ant-drawer h5').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/add category/i)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → tabs + tree chrome translated
// QA: RTL languages render with mirrored layout
