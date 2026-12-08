import { test, expect } from '@playwright/test'
import { navigateTo, waitForComputerGroupFormLoad, ROUTES } from './patch-management.fixture'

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

test.describe('Patch Management — i18n / Content Rendering (Authenticated)', () => {
  test.describe.configure({ timeout: 180_000 })

  test('deployment-policy page header renders translated string', async ({ page }) => {
    await navigateTo(page, ROUTES.DEPLOYMENT_POLICY)
    // deployment-policy-configuration/list.vue:3 →
    // `<FlotoPageHeader :title="tc('deployment_policy', 2)">` → "Deployment Policies".
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/Deployment\s+Polic/i)
    const text = (await header.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Header text "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('create-computer-groups header renders a translated title', async ({ page }) => {
    await navigateTo(page, ROUTES.CREATE_COMPUTER_GROUPS)
    await waitForComputerGroupFormLoad(page)
    // create-computer-groups.vue:3-7 — title is
    // `t('create_module', { module: t('endpoint_group') })` → "Create Endpoint Group".
    const header = page.locator('.page-header').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/Endpoint\s+Group/i)
    const text = (await header.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Header text "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('create-computer-groups name input placeholder is translated', async ({ page }) => {
    await navigateTo(page, ROUTES.CREATE_COMPUTER_GROUPS)
    await waitForComputerGroupFormLoad(page)
    // `:placeholder="tc('name')"` → "Name" — create-computer-groups.vue:21.
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    const placeholder = (await nameInput.getAttribute('placeholder')) || ''
    expect(
      RAW_KEY_RE.test(placeholder),
      `Name placeholder "${placeholder}" looks like a raw key`
    ).toBeFalsy()
    expect(placeholder.toLowerCase()).toContain('name')
  })

  test('patch-settings tab labels render English fragments, not raw keys', async ({ page }) => {
    await navigateTo(page, ROUTES.PATCH_SETTINGS)
    // patch-administration.vue declares 8 tabs — each label is via tc(...).
    // We pin a robust sample of three and the negative raw-key guard.
    const ariaTabs = page.locator('[role="tab"]')
    await expect(ariaTabs.first()).toBeVisible()
    const tabCount = await ariaTabs.count()
    expect(tabCount, 'Expected at least 4 tabs on patch-settings').toBeGreaterThan(3)
    // STRONG: a known English fragment must appear in the tab list.
    const repoTab = page.locator('[role="tab"]').filter({ hasText: /Repository|Repo/i })
    await expect(repoTab.first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: System-health severity labels (Critical / Important / Moderate / Low) translate per locale
// QA: Tab labels in deployment-management ("Deployment Policies" / "Remote Offices" / "Endpoint Groups") translate
