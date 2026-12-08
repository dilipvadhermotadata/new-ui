import { test, expect } from '@playwright/test'
import { navigateTo, pageHeader } from './change-model.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned (change-model, type: change)
 *
 * Pin high-traffic labels to MCP-captured English text + guard against raw keys.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Change Model — i18n / Content Rendering (Authenticated)', () => {

  test('list header renders the translated "Transition Model" title, not a raw key', async ({ page }) => {
    await navigateTo(page)
    const header = page.locator('h4').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText('Transition Model')
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`
    ).toBeFalsy()
  })

  test('create page header renders "Create Model"', async ({ page }) => {
    await navigateTo(page, 'create')
    await expect(pageHeader(page)).toContainText('Create Model')
  })

  test('list type tabs render translated labels', async ({ page }) => {
    await navigateTo(page)
    // MCP-captured: the list has Request / Problem / Change / Release type tabs.
    await expect(page.getByRole('tab', { name: 'Change' }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Request' }).first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Non-English locale → all transition-model strings translated
