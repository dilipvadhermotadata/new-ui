import { test, expect } from '@playwright/test'
import { navigateTo } from './support-portal.fixture'

/**
 * I18N / CONTENT RENDERING (GAP-FILL) — Dev Owned
 * Pins the gap-route headers/labels to resolved English text + a negative guard
 * against raw-key-shaped strings. MCP-confirmed (live browser_snapshot).
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Support Portal (gaps) — i18n / Content Rendering (Authenticated)', () => {
  test('reset-password renders the "Reset Password" header, not a raw key', async ({ page }) => {
    await navigateTo(page, 'reset-password')
    const header = page.getByText('Reset Password', { exact: true }).first()
    await expect(header).toBeVisible()
    const text = (await header.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Header "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('question-answer-portal renders its prompt + Answer label', async ({ page }) => {
    await navigateTo(page, 'question-answer-portal')
    // MCP-confirmed copy
    await expect(page.getByText('Please answer the following questions', { exact: false }).first()).toBeVisible()
    const answerLabel = page.getByText('Answer', { exact: true }).first()
    await expect(answerLabel).toBeVisible()
    const text = (await answerLabel.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Label "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('import-csv-batch renders the "Request Batches" header + table columns', async ({ page }) => {
    await navigateTo(page, 'import-csv-batch/request')
    // MCP-confirmed header + a representative column label
    await expect(page.getByText('Request Batches', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Batch Number', { exact: true }).first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch locale → reset-password / Q&A / batch labels translate
