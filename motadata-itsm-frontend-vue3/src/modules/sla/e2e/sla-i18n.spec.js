import { test, expect } from '@playwright/test'
import { navigateTo, waitForFormLoad } from './sla.fixture'

/**
 * SLA — i18n / CONTENT RENDERING (Dev Owned)
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, this class of bugs is silent in unit
 * tests but visible to users. We pin high-traffic labels to their resolved
 * text AND add a negative guard against key-like strings.
 *
 * MCP-UNVALIDATED: server was down + locale JSON is backend-loaded, so positive
 * assertions use tolerant matchers. The module name "SLA" is always part of the
 * create header (`t('value_sla', { value: t('create') })` → "Create SLA"), and
 * the create button resolves to "Create" (`t('create')`). The negative raw-key
 * guard is the real i18n breakage detector here.
 */
const RAW_KEY_RE = /[a-z0-9]+([._][a-z0-9]+)+/i  // dotted/underscored key fragment

test.describe('SLA — i18n / Content Rendering (Authenticated)', () => {

  test('create header renders translated string, not a raw key', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // STRONG positive — composed title always contains the module token "SLA".
    await expect(header).toContainText(/SLA/i)
    // STRONG negative — header text must not leak a raw i18n key (e.g. "value_sla").
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`,
    ).toBeFalsy()
  })

  test('create form submit + cancel buttons render translated labels', async ({ page }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    // Submit = t('create') → "Create"; Cancel = t('cancel') → "Cancel".
    await expect(page.locator('#create-update-sla-btn')).toContainText(/create/i)
    const cancel = page.locator('#cancel-btn').first()
    await expect(cancel).toBeVisible()
    const cancelText = (await cancel.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(cancelText), `Cancel label "${cancelText}" looks like a raw key`).toBeFalsy()
  })

  test('list create button renders a translated label, not a raw key', async ({ page }) => {
    await navigateTo(page)
    const createBtn = page.locator('#create-sla-btn').first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create button not visible — requires customSLA license/permission')
    // Label = t('create_sla'). Must contain "SLA" and not look like a raw key.
    await expect(createBtn).toContainText(/SLA/i)
    const text = (await createBtn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Create button "${text}" looks like a raw key`).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL languages render with mirrored layout
// QA: Time-unit labels (days/hours) pluralize correctly per count
