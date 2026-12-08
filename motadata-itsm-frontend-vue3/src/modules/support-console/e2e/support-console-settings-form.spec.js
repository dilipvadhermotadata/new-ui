import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, openTab } from './support-console.fixture'

/**
 * SETTINGS / CONSOLE TESTS — Dev Owned
 *
 * The module is a single-route "Application Maintenance" console — a left MTab
 * hub of maintenance sub-features. Dev verifies the tab shell renders, tabs
 * switch, and two representative tabs expose their controls + validation
 * surface. Running the actual maintenance actions is QA territory.
 *
 * MCP-confirmed (live browser_snapshot):
 *   Data Indexing pane → module checkboxes + Reindex (disabled until a check)
 *   Network Diagnosis pane → Ping/Telnet/Traceroute/DNS radios, IP Address (*),
 *                            Submit + Reset
 */
test.describe('Support Console — Tabs & Controls (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Tab shell ────────────────────────────────────────────────────────────

  test('the maintenance tabs render', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'Data Indexing', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Database Backup', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Log Configuration', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Network Diagnosis', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Application Monitoring', exact: true }).first()).toBeVisible()
  })

  test('Data Indexing tab is active on initial load', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'Data Indexing', exact: true }).first())
      .toHaveAttribute('aria-selected', 'true')
  })

  test('switching to the Network Diagnosis tab activates it', async ({ page }) => {
    const tab = await openTab(page, 'Network Diagnosis')
    await expect(tab).toHaveAttribute('aria-selected', 'true')
  })

  test('switching to the Language Preference tab activates it', async ({ page }) => {
    const tab = await openTab(page, 'Language Preference')
    await expect(tab).toHaveAttribute('aria-selected', 'true')
  })

  // ── Data Indexing pane — controls + behavior ───────────────────────────────

  test('Data Indexing pane shows module checkboxes', async ({ page }) => {
    await expect(page.getByText('Request', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Problem', { exact: true }).first()).toBeVisible()
  })

  test('Reindex button is disabled until a module is selected', async ({ page }) => {
    // MCP-confirmed: Reindex starts disabled with nothing checked
    const reindexBtn = page.getByRole('button', { name: 'Reindex' }).first()
    await expect(reindexBtn).toBeVisible()
    await expect(reindexBtn).toBeDisabled()
  })

  test('checking a module enables the Reindex button', async ({ page }) => {
    const reindexBtn = page.getByRole('button', { name: 'Reindex' }).first()
    await expect(reindexBtn).toBeDisabled()
    // toggle the "Request" module checkbox
    await page.getByText('Request', { exact: true }).first().click()
    await page.waitForTimeout(500)
    // STRONG: Reindex must become actionable after a selection
    await expect(reindexBtn).toBeEnabled()
  })

  // ── Network Diagnosis pane — form validation surface ───────────────────────

  test('Network Diagnosis exposes the diagnostic type radios and actions', async ({ page }) => {
    await openTab(page, 'Network Diagnosis')
    // AntD radio keeps the native input hidden — assert the visible labels.
    await expect(page.getByText('Ping', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Telnet', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Traceroute', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /^Submit$/i }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /^Reset$/i }).first()).toBeVisible()
  })

  test('Network Diagnosis IP Address field is required and editable', async ({ page }) => {
    await openTab(page, 'Network Diagnosis')
    const ipInput = page.getByRole('textbox', { name: 'IP Address' }).first()
    await expect(ipInput).toBeVisible()
    await expect(ipInput).toBeEditable()
    // MCP-confirmed: IP Address label carries a required asterisk
    await expect(
      page.locator('.ant-form-item-required').first(),
      'No required (*) marker found on the Network Diagnosis form',
    ).toBeVisible()
  })

  test('submitting Network Diagnosis with an empty IP Address surfaces an inline error', async ({ page }) => {
    await openTab(page, 'Network Diagnosis')
    const ipInput = page.getByRole('textbox', { name: 'IP Address' }).first()
    await expect(ipInput).toBeVisible()
    await ipInput.fill('')
    await page.getByRole('button', { name: /^Submit$/i }).first().click()
    await page.waitForTimeout(1500)
    // STRONG: AntD-specific class — refuses to pass on blank-page bugs.
    await expect(
      page.locator('.ant-form-item-explain-error').first(),
      'Empty IP Address produced no .ant-form-item-explain-error — validation missing',
    ).toBeVisible()
  })

  test('console has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Reindex selected modules → job starts + completes
// QA: Database Backup schedule saves + runs on schedule
// QA: Log Download → file downloads with selected filters
// QA: Network Diagnosis Ping/Telnet/Traceroute → returns real diagnostic output
// QA: Data Archiving / Auto-Purge rules apply to the correct records
// QA: Product License upload → license applied + features unlocked
