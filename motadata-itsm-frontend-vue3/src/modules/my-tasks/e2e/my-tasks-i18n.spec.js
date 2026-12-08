import { test, expect } from '@playwright/test'
import { navigateToList, navigateTo, waitForFormLoad } from './my-tasks.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * Industry standard: an SPA must never render raw translation keys to users.
 * If the i18n loader, locale fallback, or key path breaks, this whole class
 * of bugs is silent in unit tests but visible to users. These assertions
 * pin down a handful of high-traffic labels to their resolved English text.
 *
 * Accuracy:
 *  - toHaveText / toContainText with the EXACT expected string is STRONG
 *  - A raw key like "my-tasks-module.tasks" or "create_task" would fail
 *  - Regex /^[a-z_.-]+$/ for the entire header is the negative guard
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/i

test.describe('My-Tasks - i18n / Content Rendering (Authenticated)', () => {

  test('list page header renders translated "Tasks" string, not a raw key', async ({ page }) => {
    await navigateToList(page)
    const header = page.locator('[class*="page-header"]').first()
    await expect(header).toBeVisible()
    // STRONG positive: exact translated word visible in the header chrome.
    await expect(header).toContainText(/Tasks?\b/)
    // STRONG negative: header text must not match a raw i18n key pattern.
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key (no spaces, all-lower-with-dots)`,
    ).toBeFalsy()
  })

  test('create page header renders translated "Create Task", not a raw key', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    const header = page.locator('[class*="page-header"]').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText('Create Task')
    // Submit + cancel buttons must read translated labels.
    await expect(page.locator('#create-btn')).toHaveText(/^\s*Create\s*$/i)
    await expect(page.locator('#cancel-btn')).toHaveText(/^\s*Cancel\s*$/i)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL languages render with mirrored layout
// QA: Number / currency / date formatting follows locale
