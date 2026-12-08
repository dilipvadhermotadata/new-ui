import { test, expect } from '@playwright/test'
import {
  navigateTo,
  navigateToList,
  waitForFormLoad,
} from './remote-deployment.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, this whole class of bugs is silent in
 * unit tests but visible to users. These tests pin a handful of high-traffic
 * labels to their resolved English fragments AND add a negative guard against
 * key-like strings (lowercase-with-underscores-and-dots).
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Remote Deployment — i18n / Content Rendering (Authenticated)', () => {
  test('list-page header renders a translated string, not a raw key', async ({
    page,
  }) => {
    await navigateToList(page)
    // FlotoPageHeader title in list.vue:22 comes from `tc(moduleName, 2)`
    // where moduleName is the configType — e.g. "Remote Deployments" plural.
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    // STRONG positive — English resolution must contain the word "Deployment".
    await expect(header).toContainText(/Deployment/i)
    // STRONG negative — header text must not look like a raw i18n key.
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`
    ).toBeFalsy()
  })

  test('create-page header renders a translated string, not a raw key', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    // create.vue:14 passes `:title="t('create_type_deployment', { type: ... })"`
    // → resolved English: "Create Patch Deployment" (or Packages / Registry).
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/Create.*Deployment/i)
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`
    ).toBeFalsy()
  })

  test('create-page Publish / Cancel buttons render translated labels', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    // create.vue:25  `tc('publish')`  → "Publish"
    // create.vue:54  `t('cancel')`    → "Cancel"
    const publishBtn = page.locator('#publish-btn')
    const cancelBtn = page.locator('#cancel-btn')
    await expect(publishBtn).toBeVisible()
    await expect(cancelBtn).toBeVisible()
    const publishText = (await publishBtn.textContent())?.trim() || ''
    const cancelText = (await cancelBtn.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(publishText),
      `Publish label "${publishText}" is a raw key`
    ).toBeFalsy()
    expect(
      RAW_KEY_RE.test(cancelText),
      `Cancel label "${cancelText}" is a raw key`
    ).toBeFalsy()
    expect(publishText.toLowerCase()).toContain('publish')
    expect(cancelText.toLowerCase()).toContain('cancel')
  })

  test('create-page Save as Draft button renders translated label', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await waitForFormLoad(page)
    // create.vue:41  `t('save_as_draft')` → "Save as Draft".
    // canSaveAsDraft defaults to true (create.vue:112) so the button is
    // present in the default flow.
    const draftBtn = page.locator('#saveas-draft-btn')
    await expect(draftBtn).toBeVisible()
    const text = (await draftBtn.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Save-as-draft label "${text}" is a raw key`
    ).toBeFalsy()
    // STRONG: English resolution contains the word "draft".
    expect(text.toLowerCase()).toContain('draft')
  })

  test('list-page Create button renders translated label', async ({
    page,
  }) => {
    await navigateToList(page)
    // list.vue:68  `t('create_module', { module: tc(moduleName) })` →
    // "Create Remote Deployment" (or similar). FlotoLink renders as <a>.
    const createLink = page.getByRole('link', { name: /^Create\b/i }).first()
    await expect(createLink).toBeVisible()
    const text = (await createLink.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Create-module label "${text}" is a raw key`
    ).toBeFalsy()
    expect(text.toLowerCase()).toContain('create')
  })

  test('list-page search bar placeholder is translated', async ({ page }) => {
    await navigateToList(page)
    // FlotoSearchBar default placeholder pattern proven by sister modules.
    const searchInput = page
      .locator('input[placeholder="Select field to search..."]')
      .first()
    await expect(searchInput).toBeVisible()
    const placeholder = (await searchInput.getAttribute('placeholder')) || ''
    expect(
      RAW_KEY_RE.test(placeholder),
      `Search placeholder "${placeholder}" looks like a raw key`
    ).toBeFalsy()
    expect(placeholder.toLowerCase()).toContain('search')
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL languages render with mirrored layout
// QA: Status labels (Draft, Ready to Deploy, In Progress, Completed) translate consistently
// QA: configType-specific labels differ correctly across patch / packages / registry
