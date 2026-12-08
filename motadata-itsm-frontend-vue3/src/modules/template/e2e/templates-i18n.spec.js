import { test, expect } from '@playwright/test'
import {
  navigateToList,
  navigateToCreate,
  createTemplateButton,
  moduleTabs,
} from './templates.fixture'

/**
 * TEMPLATES — i18n / CONTENT RENDERING (Dev Owned)
 *
 * An SPA must never render raw translation keys to users. We pin high-traffic
 * labels to their resolved text AND add a negative guard against key-like
 * strings (dotted/underscored fragments).
 *
 * Captured live text:
 *   - List header      = "Templates"
 *   - Create entry     = t('create_template')        → "Create Template"
 *   - Module tabs      = Request / Problem / Change / Release
 *   - Column headers   = Name / Description / Enabled / Actions
 *   - Form header      = t('create_value_template')  → "Create Request Template"
 *   - Form field label = t('template_name')          → "Template Name"
 */
const RAW_KEY_RE = /[a-z0-9]+([._][a-z0-9]+)+/i

test.describe('Templates — i18n / Content Rendering (Authenticated)', () => {
  test('"Create Template" entry renders a translated label, not a raw key', async ({ page }) => {
    await navigateToList(page)
    const btn = createTemplateButton(page)
    await expect(btn).toBeVisible()
    await expect(btn).toContainText(/create template/i)
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Create entry "${text}" looks like a raw key`).toBeFalsy()
  })

  test('module tabs render the four translated module names, not raw keys', async ({ page }) => {
    await navigateToList(page)
    const tabs = moduleTabs(page)
    await tabs.first().waitFor({ state: 'visible', timeout: 15000 })
    const count = await tabs.count()
    expect(count, 'Expected the four module tabs').toBeGreaterThanOrEqual(4)
    for (let i = 0; i < count; i++) {
      const text = (await tabs.nth(i).textContent())?.trim() || ''
      expect(text.length, 'Module tab label is empty').toBeGreaterThan(1)
      expect(RAW_KEY_RE.test(text), `Module tab "${text}" looks like a raw key`).toBeFalsy()
    }
  })

  test('list column headers render translated labels', async ({ page }) => {
    await navigateToList(page)
    const head = page.locator('table thead, table tr').first()
    await expect(head).toContainText(/name/i)
    await expect(head).toContainText(/description/i)
    await expect(head).toContainText(/enabled/i)
    await expect(head).toContainText(/actions/i)
  })

  test('create-form header renders "Create Request Template", not a raw key', async ({ page }) => {
    await navigateToCreate(page)
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/create request template/i)
    const text = (await header.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Form header "${text}" contains a raw key`).toBeFalsy()
  })

  test('create-form field label renders "Template Name", not a raw key', async ({ page }) => {
    await navigateToCreate(page)
    const label = page.locator('#template-name').first()
    await expect(label).toBeVisible()
    await expect(label).toContainText(/template name/i)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all chrome + labels translated
// QA: RTL languages render with mirrored layout
