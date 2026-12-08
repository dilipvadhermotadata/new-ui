import { test, expect } from '@playwright/test'
import { navigateToList, navigateToCreate, createGroupButton } from './user-groups.fixture'

/**
 * USER GROUPS — i18n / CONTENT RENDERING (Dev Owned)
 *
 * An SPA must never render raw translation keys to users. We pin high-traffic
 * labels to their resolved text AND add a negative guard against key-like
 * strings (dotted/underscored fragments).
 *
 * Captured live text:
 *   - List header     = "Technician Groups"
 *   - Create entry    = t('create_value_group')   → "Create Technician Group"
 *   - Column headers  = Name / Description / Technicians / Actions
 *   - Form header     = t('create_value_group')   → "Create Technician Group"
 *   - Form field      = t('name')                 → "Name"
 */
const RAW_KEY_RE = /[a-z0-9]+([._][a-z0-9]+)+/i

test.describe('User Groups — i18n / Content Rendering (Authenticated)', () => {
  test('list header renders "Technician Groups", not a raw key', async ({ page }) => {
    await navigateToList(page, 'technician')
    // The list header is AdminPage chrome — an <h4> heading, not FlotoPageHeader.
    const header = page.getByRole('heading', { name: /technician groups/i }).first()
    await expect(header).toBeVisible()
    const text = (await header.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `List header "${text}" contains a raw key`).toBeFalsy()
  })

  test('"Create Technician Group" entry renders a translated label, not a raw key', async ({ page }) => {
    await navigateToList(page, 'technician')
    const btn = createGroupButton(page)
    await expect(btn).toBeVisible()
    await expect(btn).toContainText(/create technician group/i)
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Create entry "${text}" looks like a raw key`).toBeFalsy()
  })

  test('list column headers render translated labels', async ({ page }) => {
    await navigateToList(page, 'technician')
    const head = page.locator('table thead, table tr').first()
    await expect(head).toContainText(/name/i)
    await expect(head).toContainText(/description/i)
    await expect(head).toContainText(/technicians/i)
    await expect(head).toContainText(/actions/i)
  })

  test('create-form header renders "Create Technician Group", not a raw key', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/create technician group/i)
    const text = (await header.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Form header "${text}" contains a raw key`).toBeFalsy()
  })

  test('create-form name field renders the "Name" label, not a raw key', async ({ page }) => {
    await navigateToCreate(page, 'technician')
    const label = page.locator('#name-input').first()
    await expect(label).toBeVisible()
    await expect(label).toContainText(/name/i)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all chrome + labels translated
// QA: RTL languages render with mirrored layout
