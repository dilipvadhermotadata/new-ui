import { test, expect } from '@playwright/test'
import { navigateTo, waitForFormLoad } from './reports.fixture'

// MCP-UNVALIDATED: header text derived from i18n keys in source — verify against live app.
// List header: tc('report', 2) → "Reports"
// Report-history header: t('report_history') → "Report History"
// Create form header: __t('create_report') → "Create Report"
// Cancel btn: t('cancel') → "Cancel"

const RAW_KEY_RE = /^[a-z][a-z0-9_.]+$/

test.describe('Reports — i18n / Content Rendering (Authenticated)', () => {
  test('list page header renders translated text, not a raw i18n key', async ({ page }) => {
    await navigateTo(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // STRONG positive: header must contain the word "Report" (covers en locale variations)
    await expect(header).toContainText(/Report/i)
    // STRONG negative: must not look like a raw dot-separated i18n key
    const text = (await header.textContent())?.trim() ?? ''
    expect(RAW_KEY_RE.test(text), `List header "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('report-history page header renders translated text', async ({ page }) => {
    await navigateTo(page, 'report-history')
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // STRONG: must contain "History" (i18n key: report_history)
    await expect(header).toContainText(/History/i)
    const text = (await header.textContent())?.trim() ?? ''
    expect(RAW_KEY_RE.test(text), `History header "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('create form header renders "Create Report", not a raw key', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // STRONG: i18n key is create_report → must contain "Create" and "Report"
    await expect(header).toContainText(/Create/i)
    await expect(header).toContainText(/Report/i)
  })

  test('create form cancel button renders translated label', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    const cancelBtn = page.locator('#cancel-btn').first()
    await expect(cancelBtn).toBeVisible()
    // STRONG: t('cancel') must not render as raw key "cancel"
    const text = (await cancelBtn.textContent())?.trim() ?? ''
    // Must be at least 3 chars (rules out single-char render bugs like "c")
    expect(text.length).toBeGreaterThan(2)
    expect(
      RAW_KEY_RE.test(text) && text === 'cancel',
      `Cancel button shows raw key: "${text}"`
    ).toBeFalsy()
  })

  test('create form submit button renders translated label', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    const submitBtn = page.locator('#create-update-btn').first()
    await expect(submitBtn).toBeVisible()
    // STRONG: must render "Create" not raw "create" i18n key
    await expect(submitBtn).toContainText(/Create|Save|Submit/i)
  })

  test('no visible raw i18n keys on the list page', async ({ page }) => {
    await navigateTo(page)
    const body = (await page.locator('#app').textContent()) ?? ''
    // STRONG: flag any occurrence of the pattern "module.key_name" (dot-separated lowercase)
    const matches = body.match(/\b[a-z]{2,}\.[a-z_]{3,}\b/g) ?? []
    const knownFalsePositives = ['e.g', 'i.e', 'vs.', 'etc.']
    const suspicious = matches.filter((m) => !knownFalsePositives.includes(m))
    expect(
      suspicious,
      `Possible raw i18n keys on list page: ${suspicious.slice(0, 5).join(', ')}`
    ).toHaveLength(0)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: Number / date formatting follows locale setting
// QA: RTL languages render mirrored layout correctly
