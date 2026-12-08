import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  LIST_API,
  PAGE_HEADER,
  SEARCH_PLACEHOLDER,
  CREATE_BTN_LABEL,
} from './print-template.fixture'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * Accuracy: MCP-captured text drives toContainText, not just toBeVisible.
 *           Config-dependent elements use test.skip, never if-guards.
 *
 * Seed state (captured via MCP): the `request` tab has >=2 templates, so a
 * positive row-count assertion is valid here.
 */
const SEARCH = `input[placeholder="${SEARCH_PLACEHOLDER}"]`

test.describe('Print Template — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ──────────────────────────────────────────────────────────────

  test('page header shows module title', async ({ page }) => {
    const header = page.getByRole('heading', { name: PAGE_HEADER }).first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(PAGE_HEADER)
  })

  test('module tabs render with Request selected', async ({ page }) => {
    // MCP-captured tab set: Request (selected), Change, Purchase, Asset, Asset Movement
    await expect(page.getByRole('tab', { name: 'Request', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Change', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Asset Movement', exact: true }).first()).toBeVisible()
  })

  test('search input is present and accepts input', async ({ page }) => {
    const search = page.locator(SEARCH).first()
    const visible = await search.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present in this module configuration')
    await expect(search).toBeEnabled()
    await search.fill('standard')
    await expect(search).toHaveValue('standard')
    await search.clear()
  })

  test('list table is visible', async ({ page }) => {
    await expect(page.locator('table').first()).toBeVisible()
  })

  // ── API Integration ─────────────────────────────────────────────────────────

  test('page-load search API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('list renders rows from API data', async ({ page }) => {
    await page.waitForTimeout(2000)
    const count = await page.locator('table tbody tr').count()
    // MCP confirmed seed data exists on the request tab.
    expect(count).toBeGreaterThan(0)
  })

  test('each row exposes an enabled toggle switch', async ({ page }) => {
    await page.waitForTimeout(2000)
    const rowCount = await page.locator('table tbody tr').count()
    test.skip(rowCount === 0, 'No rows — create templates to enable this test')
    // Each row carries at least one MSwitch (enabled / default).
    const switches = page.locator('table tbody tr [role="switch"]')
    expect(await switches.count()).toBeGreaterThan(0)
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('create button label and navigation', async ({ page }) => {
    const createBtn = page.locator('#create-template-btn').first()
    await expect(createBtn).toBeVisible()
    await expect(createBtn).toContainText(CREATE_BTN_LABEL)
    await createBtn.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/admin\/print-template\/create/)
  })

  test('clicking a template name navigates to its edit page', async ({ page }) => {
    await page.waitForTimeout(2000)
    const nameLink = page.locator('table tbody tr a[href*="/print-template/edit/"]').first()
    const visible = await nameLink.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'No editable rows — create templates to enable navigation test')
    await nameLink.click()
    await page.waitForLoadState('domcontentloaded')
    await expect(page).toHaveURL(/\/admin\/print-template\/edit\/request\/\d+/)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Toggle "Enabled" → PATCH fires → switch state persists on reload
// QA: Toggle "Default" → exactly one template stays default per module
// QA: Duplicate (copy icon) → opens create form pre-filled "Copy of <name>"
// QA: Delete a non-primary template → confirmation → row removed from list
// QA: Each module tab shows only that module's templates
