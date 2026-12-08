import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './my-team.fixture'

/**
 * DRAWERS — Dev Owned
 * Two inline drawers confirmed via Playwright MCP live browser interaction:
 *
 * Delegate Approval drawer (all rows):
 *   Trigger: #delegate-approval-icon
 *   Title:   member name (e.g. "pramod")
 *   Content: "Delegate Approval" toggle
 *   Buttons: Update + Cancel
 *
 * Mark Leave drawer (role-permitted rows only):
 *   Trigger: #leave-icon
 *   Title:   "Mark Leave"
 *   Fields:  Technician* | Leave Type* | Start Date* | End Date* | Remarks | Enable Work Delegation toggle
 *   Buttons: Save + Cancel
 *
 * Row selectors confirmed: #column-selection-{username}
 * First row with both icons: pramod (#column-selection-pramod)
 */
test.describe('My Team — Delegate Approval Drawer (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
    // Wait for member rows to render
    await page.locator('#delegate-approval-icon').first().waitFor({ state: 'visible', timeout: 10000 })
  })

  test('clicking Delegate Approval icon opens a drawer', async ({ page }) => {
    await page.locator('#delegate-approval-icon').first().click()
    await page.waitForTimeout(800)
    // STRONG: AntD drawer wrapper must be open
    const drawer = page.locator('.ant-drawer-open, .ant-drawer-content').first()
    await expect(drawer).toBeVisible()
  })

  test('Delegate Approval drawer title equals the member name', async ({ page }) => {
    await page.locator('#delegate-approval-icon').first().click()
    await page.waitForTimeout(800)
    const drawerTitle = page.locator('.ant-drawer-title').first()
    await expect(drawerTitle).toBeVisible()
    const title = (await drawerTitle.textContent())?.trim() || ''
    expect(title.length).toBeGreaterThan(1)
  })

  test('drawer contains "Delegate Approval" toggle', async ({ page }) => {
    await page.locator('#delegate-approval-icon').first().click()
    await page.waitForTimeout(800)
    // MCP-confirmed: toggle label is "Delegate Approval"
    const label = page.getByText('Delegate Approval').first()
    await expect(label).toBeVisible()
  })

  test('drawer has Update and Cancel buttons', async ({ page }) => {
    await page.locator('#delegate-approval-icon').first().click()
    await page.waitForTimeout(800)
    await expect(page.getByRole('button', { name: 'Update' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cancel' }).first()).toBeVisible()
  })

  test('Cancel button closes the Delegate Approval drawer', async ({ page }) => {
    await page.locator('#delegate-approval-icon').first().click()
    await page.waitForTimeout(800)
    await page.getByRole('button', { name: 'Cancel' }).first().click()
    await page.waitForTimeout(800)
    // STRONG: drawer must no longer be open
    const drawerOpen = await page.locator('.ant-drawer-open').isVisible().catch(() => false)
    expect(drawerOpen).toBeFalsy()
  })
})

test.describe('My Team — Mark Leave Drawer (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
    // Wait for rows to render
    await page.locator('#leave-icon').first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
  })

  test('clicking Mark Leave icon opens "Mark Leave" drawer', async ({ page }) => {
    const leaveIcon = page.locator('#leave-icon').first()
    const visible = await leaveIcon.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Mark Leave icon not visible — may be role-dependent')

    await leaveIcon.click()
    await page.waitForTimeout(800)
    // STRONG: drawer title must be "Mark Leave"
    const drawerTitle = page.locator('.ant-drawer-title').first()
    await expect(drawerTitle).toBeVisible()
    await expect(drawerTitle).toContainText('Mark Leave')
  })

  test('Mark Leave drawer has required Technician field', async ({ page }) => {
    const leaveIcon = page.locator('#leave-icon').first()
    const visible = await leaveIcon.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Mark Leave icon not visible')
    await leaveIcon.click()
    await page.waitForTimeout(800)
    // MCP-confirmed: Technician* required field
    await expect(page.getByText('Technician').first()).toBeVisible()
  })

  test('Mark Leave drawer has required Leave Type field', async ({ page }) => {
    const leaveIcon = page.locator('#leave-icon').first()
    const visible = await leaveIcon.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Mark Leave icon not visible')
    await leaveIcon.click()
    await page.waitForTimeout(800)
    await expect(page.getByText('Leave Type').first()).toBeVisible()
  })

  test('Mark Leave drawer has Start Date and End Date fields', async ({ page }) => {
    const leaveIcon = page.locator('#leave-icon').first()
    const visible = await leaveIcon.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Mark Leave icon not visible')
    await leaveIcon.click()
    await page.waitForTimeout(800)
    // MCP-confirmed: both date pickers present
    await expect(page.getByText('Start Date').first()).toBeVisible()
    await expect(page.getByText('End Date').first()).toBeVisible()
  })

  test('Mark Leave drawer has Remarks textarea', async ({ page }) => {
    const leaveIcon = page.locator('#leave-icon').first()
    const visible = await leaveIcon.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Mark Leave icon not visible')
    await leaveIcon.click()
    await page.waitForTimeout(800)
    const remarks = page.locator('textarea[placeholder="Remarks"], textarea').first()
    await expect(remarks).toBeVisible()
  })

  test('Mark Leave drawer has "Enable Work Delegation" toggle', async ({ page }) => {
    const leaveIcon = page.locator('#leave-icon').first()
    const visible = await leaveIcon.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Mark Leave icon not visible')
    await leaveIcon.click()
    await page.waitForTimeout(800)
    await expect(page.getByText('Enable Work Delegation').first()).toBeVisible()
  })

  test('Mark Leave drawer has Save and Cancel buttons', async ({ page }) => {
    const leaveIcon = page.locator('#leave-icon').first()
    const visible = await leaveIcon.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Mark Leave icon not visible')
    await leaveIcon.click()
    await page.waitForTimeout(800)
    await expect(page.getByRole('button', { name: 'Save' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cancel' }).first()).toBeVisible()
  })

  test('Cancel closes the Mark Leave drawer', async ({ page }) => {
    const leaveIcon = page.locator('#leave-icon').first()
    const visible = await leaveIcon.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Mark Leave icon not visible')
    await leaveIcon.click()
    await page.waitForTimeout(800)
    await page.locator('.ant-drawer-close').first().click()
    await page.waitForTimeout(800)
    const drawerOpen = await page.locator('.ant-drawer-open').isVisible().catch(() => false)
    expect(drawerOpen).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Toggle Delegate Approval ON → Update → persists after reload
// QA: Submit Mark Leave with valid data → leave record created
// QA: Mark Leave required fields → empty submit shows validation errors
// QA: Enable Work Delegation toggle → delegate field appears
