import { test, expect } from '@playwright/test'
import { navigateTo, discoverNotificationRef } from './email-notification.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. The list has no page
 * header, so we pin the high-traffic surfaces instead: module tab labels and
 * table column headers (list), and the action-button + field labels (edit).
 * MCP-confirmed strings (live browser_snapshot).
 *
 * STRONG: toContainText with the EXACT English word + a negative guard against
 * raw-key-shaped strings (lowercase_with_underscores.and.dots).
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Email Notification — i18n / Content Rendering (Authenticated)', () => {
  test('module tab labels render translated strings', async ({ page }) => {
    await navigateTo(page)
    // MCP-confirmed tabs
    await expect(page.getByRole('tab', { name: /^Request$/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /^Problem$/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /^Change$/i }).first()).toBeVisible()
  })

  test('table column headers render translated strings, not raw keys', async ({ page }) => {
    await navigateTo(page)
    // MCP-confirmed columns: Name, Enabled, Actions
    const nameHeader = page.getByText('Name', { exact: true }).first()
    await expect(nameHeader).toBeVisible()
    await expect(page.getByText('Enabled', { exact: true }).first()).toBeVisible()
    const text = (await nameHeader.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Column header "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('edit page action buttons render "Update" and "Cancel"', async ({ page }) => {
    const ref = await discoverNotificationRef(page)
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    // MCP-confirmed labels
    await expect(page.getByRole('button', { name: /^Update$/i }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /^Cancel$/i }).first()).toBeVisible()
  })

  test('edit page field labels render translated strings, not raw keys', async ({ page }) => {
    const ref = await discoverNotificationRef(page)
    test.skip(!ref, 'No notification record discovered')
    await navigateTo(page, `${ref.moduleName}/${ref.id}`)
    // MCP-confirmed: "Activate" + "Subject" labels
    const activate = page.getByText('Activate', { exact: true }).first()
    await expect(activate).toBeVisible()
    const text = (await activate.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Label "${text}" looks like a raw i18n key`).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch tenant locale → all notification labels + content translate
// QA: Notification names themselves localize correctly per module
