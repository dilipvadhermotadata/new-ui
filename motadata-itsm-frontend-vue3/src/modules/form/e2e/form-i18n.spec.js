import { test, expect } from '@playwright/test'
import { navigateToBuilder, waitForBuilderLoad } from './form.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, this class of bug is silent in unit
 * tests but visible to users. These tests pin the builder's high-traffic labels
 * to their resolved English fragments AND guard against key-like strings.
 *
 * All expected strings were captured live from /admin/form/product.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Form Builder — i18n / Content Rendering (Authenticated)', () => {
  test('page header renders a translated string, not a raw key', async ({
    page,
  }) => {
    await navigateToBuilder(page)
    await waitForBuilderLoad(page)
    // Header captured live: "Product Custom Fields".
    const header = page.getByRole('heading', { name: /Custom Fields/i }).first()
    await expect(header).toBeVisible()
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`
    ).toBeFalsy()
    expect(text).toMatch(/Custom Fields/i)
  })

  test('palette heading renders the translated "Custom Fields" label', async ({
    page,
  }) => {
    await navigateToBuilder(page)
    await waitForBuilderLoad(page)
    const palette = page.getByRole('heading', { name: 'Custom Fields', exact: true })
    await expect(palette).toBeVisible()
    const text = (await palette.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Palette heading "${text}" looks like a raw key`
    ).toBeFalsy()
  })

  test('palette field-group labels are translated', async ({ page }) => {
    await navigateToBuilder(page)
    await waitForBuilderLoad(page)
    // Live-captured group labels.
    for (const label of [
      'Text Fields',
      'Selection Fields',
      'Input Fields',
      'Special Fields',
    ]) {
      const el = page.getByText(label, { exact: true }).first()
      await expect(el, `group label "${label}" should render`).toBeVisible()
    }
  })

  test('palette field-control labels are translated, not raw keys', async ({
    page,
  }) => {
    await navigateToBuilder(page)
    await waitForBuilderLoad(page)
    // Live-captured control labels — each is a translated noun phrase.
    for (const label of [
      'Text Input',
      'Text Area',
      'Dropdown',
      'Number',
      'Checkbox',
      'Radio',
      'Attachment',
    ]) {
      const el = page.getByText(label, { exact: true }).first()
      await expect(el, `control "${label}" should render`).toBeVisible()
      const text = (await el.textContent())?.trim() || ''
      expect(
        RAW_KEY_RE.test(text),
        `control label "${text}" looks like a raw key`
      ).toBeFalsy()
    }
  })

  test('preview canvas empty-state renders a translated message', async ({
    page,
  }) => {
    await navigateToBuilder(page)
    await waitForBuilderLoad(page)
    // Live-captured: "No Element Found Please add some element from left sidebar".
    const emptyState = page.getByText('No Element Found', { exact: false })
    await expect(emptyState).toBeVisible()
    const text = (await emptyState.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Empty-state "${text}" looks like a raw key`
    ).toBeFalsy()
    expect(text).toMatch(/No Element Found/i)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → palette + canvas strings translate
// QA: Each draggable field's tooltip/label translates consistently
// QA: Breadcrumb segments (Admin → Supplier Management → Product Custom Fields)
