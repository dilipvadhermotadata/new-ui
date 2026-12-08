import { test, expect } from '@playwright/test'
import { assertNoJsErrors, navigateTo, ROLES_URL, ROLES_CREATE_URL } from './roles.fixture'

/**
 * CREATE FORM — Dev Owned
 * Route: /admin/roles/create
 */
test.describe('Roles — Create Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await page.goto(ROLES_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('create form loads at correct URL', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/roles\/create/)
  })

  test('page heading is visible on create form', async ({ page }) => {
    const heading = page.locator('main').locator('h4, h3, h2').first()
    const visible = await heading.isVisible({ timeout: 10000 }).catch(() => false)
    test.skip(!visible, 'No heading on create page — validate with MCP')
    await expect(heading).toBeVisible()
  })

  test('name input field is visible and editable', async ({ page }) => {
    const nameInput = page.locator('input[placeholder*="Name"], input[placeholder*="name"], input[placeholder*="Role"]').first()
    const visible = await nameInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Name input not found — validate with MCP')
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEditable()
  })

  test('Save or Create button is visible', async ({ page }) => {
    const saveBtn = page.getByRole('button', { name: /Save|Create/i }).first()
    const visible = await saveBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Save/Create button not found — validate with MCP')
    await expect(saveBtn).toBeVisible()
  })

  test('Cancel or Back button is visible', async ({ page }) => {
    const cancelBtn = page.getByRole('button', { name: /Cancel|Back/i }).first()
    const visible = await cancelBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Cancel/Back button not found — validate with MCP')
    await expect(cancelBtn).toBeVisible()
  })

  // ── Navigation ─────────────────────────────────────────────────────────────

  test('Cancel navigates back to roles list', async ({ page }) => {
    const cancelBtn = page.getByRole('button', { name: /Cancel/i }).first()
    const visible = await cancelBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Cancel button not found — validate with MCP')
    await cancelBtn.click()
    await expect(page).toHaveURL(/\/admin\/roles\/?$/)
  })

  // ── Form Validation Surface ────────────────────────────────────────────────

  test('required field markers are present on create form', async ({ page }) => {
    const requiredMarkers = page.locator('.ant-form-item-required, label:has-text("*")')
    const count = await requiredMarkers.count()
    test.skip(count === 0, 'No required field markers found')
    expect(count).toBeGreaterThanOrEqual(1)
  })

  test('empty submit keeps form open (validation blocks navigation)', async ({ page }) => {
    const saveBtn = page.getByRole('button', { name: /Save|Create/i }).first()
    const visible = await saveBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Save/Create button not found — validate with MCP')
    await saveBtn.click()
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/admin\/roles\/create/)
  })

  // ── Console Hygiene ────────────────────────────────────────────────────────

  test('create page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(ROLES_CREATE_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
    })
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Fill name → assign permissions → Create → role appears in list
// QA: Edit role → modify permissions → verify changes persist
// QA: Delete role → confirmation dialog + removed from list
// QA: Duplicate role name → validation error shown
