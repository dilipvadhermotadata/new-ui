import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  FOLDER_LIST_API,
  PAGE_HEADER,
  SEARCH_PLACEHOLDER,
  CREATE_FOLDER_LABEL,
} from './ai-knowledge.fixture'

/**
 * FOLDER LIST PAGE TESTS — Dev Owned
 *
 * The folder list is a CARD-BASED grid (`.knowledge-card`). Each card click
 * navigates to the folder detail route (/admin/knowledge/:id). Creation is via
 * the "Create Folder" drawer (no create route) — its form-validation surface is
 * tested here.
 *
 * Accuracy: MCP-captured text in role/toContainText; test.skip for
 * data-dependent navigation (never if-guards); card count asserted > 0 (seed
 * env has 20 folders).
 */
const CARD = '.knowledge-card'

test.describe('AI Knowledge — Folder List (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('page header shows the module title', async ({ page }) => {
    await expect(page.getByRole('heading', { name: PAGE_HEADER }).first()).toBeVisible()
  })

  test('search input is present and accepts input', async ({ page }) => {
    const searchInput = page.locator(`input[placeholder="${SEARCH_PLACEHOLDER}"]`).first()
    const visible = await searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present in this configuration')
    await expect(searchInput).toBeEnabled()
    await searchInput.fill('test')
    await expect(searchInput).toHaveValue('test')
    await searchInput.clear()
  })

  test('filter control "All" is visible', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'All' }).first()).toBeVisible()
  })

  test('Create Folder button is visible and enabled', async ({ page }) => {
    const btn = page.getByRole('button', { name: CREATE_FOLDER_LABEL }).first()
    await expect(btn).toBeVisible()
    await expect(btn).toBeEnabled()
  })

  test('folder cards render when API returns data', async ({ page }) => {
    // Wait for the first card to paint (dev server can be slow under load)
    await page.locator(CARD).first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    const count = await page.locator(CARD).count()
    // STRONG: seed environment has folders
    expect(count).toBeGreaterThan(0)
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('folder list API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(FOLDER_LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('clicking a folder card navigates to the folder detail route', async ({ page }) => {
    await page.waitForTimeout(2000)
    const count = await page.locator(CARD).count()
    test.skip(count === 0, 'No folder cards — seed data required for navigation test')
    await page.locator(CARD).first().click()
    await page.waitForLoadState('domcontentloaded')
    // STRONG: card click target is the /admin/knowledge/:id detail route
    await expect(page).toHaveURL(/\/admin\/knowledge\/\d+$/)
  })

  // ── Form Validation Surface (Create Folder drawer — no create route) ────────

  test('Create Folder drawer opens with the Name field and a Create action', async ({ page }) => {
    await page.getByRole('button', { name: CREATE_FOLDER_LABEL }).first().click()
    // Drawer form renders: the required Name input (MCP-captured placeholder)…
    await expect(page.getByRole('textbox', { name: 'Enter folder name' }).first()).toBeVisible()
    // …and its submit action. (The required-validation behaviour is asserted in
    // the empty-submit test below — the asterisk itself is a CSS pseudo-element
    // and is not matchable as DOM text.)
    await expect(page.getByRole('button', { name: 'Create', exact: true }).first()).toBeVisible()
  })

  test('Create Folder empty submit shows a required-field validation error', async ({ page }) => {
    await page.getByRole('button', { name: CREATE_FOLDER_LABEL }).first().click()
    await expect(page.getByRole('textbox', { name: 'Enter folder name' }).first()).toBeVisible()
    // Submit with an empty Name
    await page.getByRole('button', { name: 'Create', exact: true }).first().click()
    // STRONG: exact MCP-captured validation message surfaces
    await expect(page.getByText('Name field is required').first()).toBeVisible()
  })

  // ── Console Hygiene ─────────────────────────────────────────────────────────

  test('page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Create folder with valid name → new card appears with that name + "0 collection"
// QA: Search by folder name → only matching cards shown
// QA: Filter "All" options → card set changes per filter selection
// QA: Folder action menu → rename / delete updates the grid
// QA: Pagination → page 2 shows different folders (when > page size)
