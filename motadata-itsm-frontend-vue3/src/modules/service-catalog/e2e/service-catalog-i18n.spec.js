import { test, expect } from '@playwright/test'
import { navigateTo, pageHeader } from './service-catalog.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned (service-catalog)
 *
 * Pin high-traffic labels to MCP-captured English text + guard against raw keys.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Service Catalog — i18n / Content Rendering (Authenticated)', () => {

  test('list header renders the translated "Service Catalog" title, not a raw key', async ({ page }) => {
    await navigateTo(page)
    const header = page.locator('h4').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText('Service Catalog')
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`
    ).toBeFalsy()
  })

  test('list section headings render translated labels', async ({ page }) => {
    await navigateTo(page)
    // MCP-captured: left panel "Service Categories", right panel "Services".
    await expect(page.getByRole('heading', { name: 'Service Categories' }).first()).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Services', exact: true }).first()).toBeVisible()
  })

  test('create page header renders "Create Service"', async ({ page }) => {
    await navigateTo(page, 'create')
    await expect(pageHeader(page)).toContainText('Create Service')
  })

  test('Add Service button renders translated label', async ({ page }) => {
    await navigateTo(page)
    await expect(page.getByRole('button', { name: 'Add Service' }).first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Non-English locale → all service-catalog strings translated
