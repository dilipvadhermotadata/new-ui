import { test, expect } from '@playwright/test'
import { navigateTo, discoverNotificationRef } from './event-notifications.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. We pin the page
 * header, the 3 primary tab labels, and the edit-page action buttons to their
 * resolved English text + a negative guard against raw-key-shaped strings.
 * MCP-confirmed strings (live browser_snapshot).
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Event Notifications — i18n / Content Rendering (Authenticated)', () => {
  test('page header renders "Event Notifications", not a raw key', async ({ page }) => {
    await navigateTo(page)
    const header = page.getByRole('heading', { name: 'Event Notifications' }).first()
    await expect(header).toBeVisible()
    const text = (await header.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Header "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('the three primary tabs render translated labels', async ({ page }) => {
    await navigateTo(page)
    // MCP-confirmed tab labels
    await expect(page.getByRole('tab', { name: 'App Notification' }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'SMS Notification' }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'SMS Gateway Configuration' }).first()).toBeVisible()
  })

  test('App Notification table column headers render, not raw keys', async ({ page }) => {
    await navigateTo(page)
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
    await expect(page.getByRole('button', { name: /^Update$/i }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /^Cancel$/i }).first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch tenant locale → all tab labels + notification content translate
