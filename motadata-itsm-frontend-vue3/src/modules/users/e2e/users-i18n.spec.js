import { test, expect } from '@playwright/test'
import { navigateToList, navigateToCreate, addUserButton } from './users.fixture'

/**
 * USERS — i18n / CONTENT RENDERING (Dev Owned)
 *
 * An SPA must never render raw translation keys to users. We pin high-traffic
 * labels to their resolved text AND add a negative guard against key-like
 * strings (dotted/underscored fragments).
 *
 * Captured live text:
 *   - List breadcrumb/title = "Technicians"
 *   - Add entry             = t('add_value')  → "Add Technician"
 *   - Column headers        = Name / Email / Logon Name / Department / Action
 *   - Form header           = t('add_type')   → "Add Technician"
 */
const RAW_KEY_RE = /[a-z0-9]+([._][a-z0-9]+)+/i

test.describe('Users — i18n / Content Rendering (Authenticated)', () => {
  test('"Add Technician" entry renders a translated label, not a raw key', async ({ page }) => {
    await navigateToList(page, 'technician')
    const btn = addUserButton(page)
    await expect(btn).toBeVisible()
    await expect(btn).toContainText(/add technician/i)
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Add entry "${text}" looks like a raw key`).toBeFalsy()
  })

  test('list title renders "Technicians", not a raw key', async ({ page }) => {
    await navigateToList(page, 'technician')
    const title = page.getByText(/^Technicians/).first()
    await expect(title).toBeVisible()
    const text = (await title.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `List title "${text}" looks like a raw key`).toBeFalsy()
  })

  test('list column headers render translated labels', async ({ page }) => {
    await navigateToList(page, 'technician')
    const head = page.locator('table thead, table tr').first()
    await expect(head).toContainText(/name/i)
    await expect(head).toContainText(/email/i)
    await expect(head).toContainText(/logon name/i)
    await expect(head).toContainText(/department/i)
  })

  test('create-form header renders "Add Technician", not a raw key', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/add technician/i)
    const text = (await header.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Form header "${text}" contains a raw key`).toBeFalsy()
  })

  test('FlotoSearchBar renders a translated placeholder, not a raw key', async ({ page }) => {
    await navigateToList(page, 'technician')
    const search = page.locator('input[placeholder="Select field to search..."]').first()
    await expect(search).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all chrome + labels translated
// QA: RTL languages render with mirrored layout
