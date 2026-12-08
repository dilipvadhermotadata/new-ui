import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, openCreateDrawer } from './contract-management.fixture'

/**
 * DRAWER (Create / Edit) TESTS — Dev Owned — contract-management.
 *
 * Source: views/contract-type-list.vue — FlotoCrudContainer inline drawer.
 *  Form fields:   #name-input (FlotoFormItem, rules="required|short_text")
 *                 #description-input (textarea, rules="description")
 *  Form actions:  #create-uodate-btn (submit, label create/update — typo intentional)
 *                 #cancel-input (cancel button)
 *
 * NOTE: The brief asked for a "renewal drawer". This module has no renewal
 * concept — the only drawer is the contract-type create/edit drawer covered here.
 * Renewal-drawer behaviour belongs to the sibling `contracts` module (QA stubs below).
 *
 * All selectors are code-derived (dev server DOWN) → MCP-UNVALIDATED.
 */
test.describe('Contract Management — Create/Edit Drawer (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('opening the drawer reveals the required name field', async ({ page }) => {
    await openCreateDrawer(page)
    const nameField = page.locator('#name-input').first()
    await expect(nameField).toBeVisible()
    await expect(nameField).toBeEnabled()
  })

  test('drawer shows the description field', async ({ page }) => {
    await openCreateDrawer(page)
    const descField = page.locator('#description-input').first()
    await expect(descField).toBeVisible()
  })

  test('name field accepts input', async ({ page }) => {
    await openCreateDrawer(page)
    const nameField = page.locator('#name-input input, #name-input').first()
    await nameField.fill('E2E Contract Type')
    await expect(nameField).toHaveValue('E2E Contract Type')
  })

  test('submit button is visible and enabled', async ({ page }) => {
    await openCreateDrawer(page)
    // MCP-UNVALIDATED: id `create-uodate-btn` (typo intentional in source).
    const submitBtn = page.locator('#create-uodate-btn').first()
    await expect(submitBtn).toBeVisible()
    await expect(submitBtn).toBeEnabled()
  })

  test('cancel button is present', async ({ page }) => {
    await openCreateDrawer(page)
    // MCP-UNVALIDATED: id `cancel-input`.
    const cancelBtn = page.locator('#cancel-input').first()
    await expect(cancelBtn).toBeVisible()
  })

  // ── Validation ──────────────────────────────────────────────────────────────

  test('submitting an empty form triggers a validation error', async ({ page }) => {
    await openCreateDrawer(page)
    const submitBtn = page.locator('#create-uodate-btn').first()
    await submitBtn.click()
    await page.waitForTimeout(1000)
    // name is rules="required" → at least one error must surface.
    const errors = page.locator(
      '.ant-form-item-explain-error, [class*="error-message"], .text-secondary-red'
    )
    const count = await errors.count()
    expect(count).toBeGreaterThan(0)
  })

  // ── Navigation / dismissal ──────────────────────────────────────────────────

  test('cancel dismisses the drawer without leaving the list', async ({ page }) => {
    await openCreateDrawer(page)
    const cancelBtn = page.locator('#cancel-input').first()
    await cancelBtn.click()
    await page.waitForTimeout(800)
    // Drawer's name field should be gone; URL unchanged.
    await expect(page.locator('#name-input').first()).toBeHidden()
    await expect(page).toHaveURL(/\/admin\/contract-management\/contract-types/)
  })

  test('drawer interaction produces no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateTo(page)
      await openCreateDrawer(page)
    })
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create contract type → POST /contracttype fires → row appears in list
// QA: Edit existing type → drawer pre-fills name + description → PATCH persists
// QA: short_text / description rules → boundary-length values rejected correctly
// QA: Renewal drawer (sibling `contracts` module) — renewal date, auto-renew flag
// QA: Notification settings (sibling module) — reminder lead time + recipients
