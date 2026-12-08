import { test, expect } from '@playwright/test'
import {
  navigateTo,
  navigateToList,
  waitForCreateFormLoad,
} from './patch.fixture'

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

test.describe('Patch — i18n / Content Rendering (Authenticated)', () => {
  test('list-page header renders a translated string, not a raw key', async ({
    page,
  }) => {
    await navigateToList(page)
    // FlotoPageHeader title comes from `tc('patch', 2)` → "Patches".
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    // STRONG positive — English resolution contains "Patch".
    await expect(header).toContainText(/Patch/i)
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
    await waitForCreateFormLoad(page)
    // create.vue passes `:title="\`${t('create_manual_patch')}\`"` to
    // FlotoPageHeader → resolved English: "Create Manual Patch".
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/Create.*Patch/i)
    const text = (await header.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Header text "${text}" looks like a raw i18n key`
    ).toBeFalsy()
  })

  test('create-page title input placeholder is translated', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await waitForCreateFormLoad(page)
    // manual-patch-form.vue:11 — `:placeholder="tc('title')"` → "Title".
    const titleInput = page.locator('#title-input input').first()
    await expect(titleInput).toBeVisible()
    const placeholder = (await titleInput.getAttribute('placeholder')) || ''
    expect(
      RAW_KEY_RE.test(placeholder),
      `Title placeholder "${placeholder}" looks like a raw key`
    ).toBeFalsy()
    // STRONG: contains the English word "Title".
    expect(placeholder.toLowerCase()).toContain('title')
  })

  test('create-page Create / Cancel buttons render translated labels', async ({
    page,
  }) => {
    await navigateTo(page, 'create')
    await waitForCreateFormLoad(page)
    // create.vue:25 → `tc('create')` → "Create"; cancel link is `t('cancel')`.
    const createBtn = page.locator('#create-btn')
    const cancelBtn = page.locator('#cancel-btn')
    await expect(createBtn).toBeVisible()
    await expect(cancelBtn).toBeVisible()
    const createText = (await createBtn.textContent())?.trim() || ''
    const cancelText = (await cancelBtn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(createText), `Create label "${createText}" is a raw key`).toBeFalsy()
    expect(RAW_KEY_RE.test(cancelText), `Cancel label "${cancelText}" is a raw key`).toBeFalsy()
    expect(createText.toLowerCase()).toContain('create')
    expect(cancelText.toLowerCase()).toContain('cancel')
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL languages render with mirrored layout
// QA: Patch severity / category labels translate consistently across views
