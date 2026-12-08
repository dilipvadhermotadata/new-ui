import { test, expect } from '@playwright/test'
import { navigateToType, waitForRulesLoad } from './custom-rules.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * Pins the custom-rules header + tab labels to resolved English fragments AND
 * guards against raw key-like strings. All expected strings were captured live.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Custom Rules — i18n / Content Rendering (Authenticated)', () => {
  test('header renders a translated string, not a raw key', async ({ page }) => {
    await navigateToType(page, 'knowledge')
    await waitForRulesLoad(page)
    const header = page
      .getByRole('heading', { name: 'Custom Rules', exact: true })
      .first()
    await expect(header).toBeVisible()
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header "${text}" looks like a raw i18n key`
    ).toBeFalsy()
    expect(text).toMatch(/Custom Rules/i)
  })

  test('entity tab labels are translated', async ({ page }) => {
    await navigateToType(page, 'knowledge')
    await waitForRulesLoad(page)
    // Live-captured outer entity tabs.
    for (const label of ['Knowledge', 'Purchase']) {
      const tab = page.locator('.ant-tabs-tab', { hasText: label }).first()
      await expect(tab, `entity tab "${label}" should render`).toBeVisible()
      const text = (await tab.textContent())?.trim() || ''
      expect(
        RAW_KEY_RE.test(text),
        `tab label "${text}" looks like a raw key`
      ).toBeFalsy()
    }
  })

  test('rule-stage tab labels are translated', async ({ page }) => {
    await navigateToType(page, 'knowledge')
    await waitForRulesLoad(page)
    // Live-captured inner rule-stage tabs for the knowledge entity.
    for (const label of ['Publish Rules', 'Delete Rules', 'Restore Rules']) {
      const tab = page.locator('.ant-tabs-tab', { hasText: label }).first()
      await expect(tab, `stage tab "${label}" should render`).toBeVisible()
    }
  })

  test('purchase entity exposes its own stage tabs, translated', async ({
    page,
  }) => {
    await navigateToType(page, 'purchase')
    await waitForRulesLoad(page)
    // Live-captured purchase stage tabs: "Sent for Approval", "Closed Rules".
    await expect(
      page.locator('.ant-tabs-tab', { hasText: 'Sent for Approval' }).first()
    ).toBeVisible()
    const tab = page
      .locator('.ant-tabs-tab', { hasText: 'Closed Rules' })
      .first()
    await expect(tab).toBeVisible()
    const text = (await tab.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `stage tab "${text}" looks like a raw key`
    ).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → header + all tab labels translate
// QA: Rule-form field labels (qualification, action) translate consistently
