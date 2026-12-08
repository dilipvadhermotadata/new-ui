import { test, expect } from '@playwright/test'
import { navigateTo, pageHeader, ROUTES, PAGE_HEADERS } from './release-management.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned (release-management admin settings)
 *
 * Each settings sub-page must render its translated header — never a raw i18n
 * key. Pin each header to its MCP-captured English text + assert the shared
 * breadcrumb renders the translated "Release Management" label.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Release Management — i18n / Content Rendering (Authenticated)', () => {

  for (const [route, expectedHeader] of Object.entries(PAGE_HEADERS)) {
    test(`"${route}" header renders the translated string "${expectedHeader}"`, async ({ page }) => {
      await navigateTo(page, route)
      const header = pageHeader(page)
      await expect(header).toBeVisible()
      await expect(header).toContainText(expectedHeader)
      const text = (await header.textContent())?.trim() || ''
      expect(
        RAW_KEY_RE.test(text),
        `Header text "${text}" looks like a raw i18n key`
      ).toBeFalsy()
    })
  }

  test('breadcrumb renders the translated "Release Management" label', async ({ page }) => {
    await navigateTo(page, ROUTES.riskType)
    // MCP-captured breadcrumb: Admin > Release Management > Release Risk
    await expect(page.getByText('Release Management', { exact: true }).first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale → all release-management settings strings translated
