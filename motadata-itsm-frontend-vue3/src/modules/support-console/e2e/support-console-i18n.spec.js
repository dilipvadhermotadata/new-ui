import { test, expect } from '@playwright/test'
import { navigateTo } from './support-console.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * The console has no list/form header beyond the page title, so we pin the
 * page header and the tab labels to their resolved English text + a negative
 * guard against raw-key-shaped strings. MCP-confirmed (live browser_snapshot).
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Support Console — i18n / Content Rendering (Authenticated)', () => {
  test('page header renders "Application Maintenance", not a raw key', async ({ page }) => {
    await navigateTo(page)
    const header = page.getByRole('heading', { name: 'Application Maintenance' }).first()
    await expect(header).toBeVisible()
    const text = (await header.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Header "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('console tabs render translated labels', async ({ page }) => {
    await navigateTo(page)
    // MCP-confirmed tab labels (always present for this user)
    await expect(page.getByRole('tab', { name: 'Data Indexing', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Language Preference', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Network Diagnosis', exact: true }).first()).toBeVisible()
  })

  test('first tab label is not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const tab = page.getByRole('tab', { name: 'Data Indexing', exact: true }).first()
    await expect(tab).toBeVisible()
    const text = (await tab.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Tab label "${text}" looks like a raw i18n key`).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch tenant locale → all tab labels + form fields translate
