import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, AGENT_LIST_API, TEAM_LIST_API } from './ai-studio.fixture'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * AI Studio's list is a TABBED, CARD-BASED layout (Agents / Teams) — not a
 * table. Cards use the `.knowledge-card` class and click through to an
 * edit/:id form. There is no create button (create routes are disabled).
 *
 * Accuracy: MCP-captured text in toContainText; test.skip for config-dependent
 * elements (never if-guards); card count asserted > 0 (env has seed agents).
 */
const CARD = '.knowledge-card'
const SEARCH_PLACEHOLDER = 'Select field to search...'

test.describe('AI Studio — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('page header shows the module title', async ({ page }) => {
    const header = page.getByRole('heading', { name: 'AI Studio' }).first()
    await expect(header).toBeVisible()
  })

  test('Agents and Teams tabs are present, Agents selected by default', async ({ page }) => {
    const agentsTab = page.getByRole('tab', { name: 'Agents' }).first()
    const teamsTab = page.getByRole('tab', { name: 'Teams' }).first()
    await expect(agentsTab).toBeVisible()
    await expect(teamsTab).toBeVisible()
    // STRONG: Agents is the default-selected tab
    await expect(agentsTab).toHaveAttribute('aria-selected', 'true')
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

  test('filter control "All Agents" is visible', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'All Agents' }).first()).toBeVisible()
  })

  test('agent cards render when API returns data', async ({ page }) => {
    await page.waitForTimeout(2000)
    const count = await page.locator(CARD).count()
    // STRONG: seed environment has published agents
    expect(count).toBeGreaterThan(0)
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('agent list API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(AGENT_LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation ────────────────────────────────────────────────────────────

  test('clicking an agent card navigates to the edit form', async ({ page }) => {
    await page.waitForTimeout(2000)
    const count = await page.locator(CARD).count()
    test.skip(count === 0, 'No agent cards — seed data required for navigation test')
    await page.locator(CARD).first().click()
    await page.waitForLoadState('domcontentloaded')
    // STRONG: card click target is the edit/:id route
    await expect(page).toHaveURL(/\/admin\/ai-studio\/edit\/\d+/)
  })

  test('switching to Teams tab loads team data and cards', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(TEAM_LIST_API) && resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await page.getByRole('tab', { name: 'Teams' }).first().click()
    const response = await responsePromise
    // STRONG: team list API must fire AND succeed
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
    await expect(page.getByRole('button', { name: 'All Teams' }).first()).toBeVisible()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search by agent name → only matching cards shown
// QA: Filter "All Agents" options → card set changes per filter
// QA: Grid/List view toggle → layout switches, same records
// QA: Pagination → page 2 shows different records (when > page size)
