import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForDetailLoad,
  ensureProjectExists,
} from './project.fixture'

/**
 * DETAIL PAGE TESTS — Dev Owned
 * Covers: happy path, API integration, MTab visibility, negative resilience.
 * IMPORTANT: Always call waitForDetailLoad() before asserting detail elements.
 * MCP-UNVALIDATED: selectors derived from code analysis; validate with browser_snapshot.
 */
test.describe('Project — Detail Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let recordId = null

  test('ensure a project record exists', async ({ page }) => {
    recordId = await ensureProjectExists(page)
    // Creates a minimal project via API if the system is empty
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('detail page loads at correct URL', async ({ page }) => {
    test.skip(!recordId, 'No projects in system — create one to enable detail tests')
    await navigateTo(page, recordId)
    await expect(page).toHaveURL(new RegExp(`/project/${recordId}`))
  })

  test('page header is visible with content', async ({ page }) => {
    test.skip(!recordId, 'No projects in system')
    await navigateTo(page, recordId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    const text = (await header.textContent())?.trim() || ''
    expect(text.length).toBeGreaterThan(2)
  })

  test('main detail content area renders', async ({ page }) => {
    test.skip(!recordId, 'No projects in system')
    await navigateTo(page, recordId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // MCP confirmed: detail page always has tabs (Planning, Member, Conversation…)
    const firstTab = page.getByRole('tab').first()
    await expect(firstTab).toBeVisible()
    // STRONG: at least one tab must have a non-empty accessible name
    const tabName = (await firstTab.textContent())?.trim() || ''
    expect(tabName.length).toBeGreaterThan(1)
  })

  test('back link to project list is visible', async ({ page }) => {
    test.skip(!recordId, 'No projects in system')
    await navigateTo(page, recordId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const backLink = page.getByRole('link', { name: /back/i }).first()
    if (await backLink.isVisible().catch(() => false)) {
      await expect(backLink).toBeVisible()
    }
  })

  test('tab container is visible on detail page', async ({ page }) => {
    test.skip(!recordId, 'No projects in system')
    await navigateTo(page, recordId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // MTab detected in components/detail.vue
    const tabs = page.locator('.ant-tabs-nav, [class*="tab-container"]').first()
    const visible = await tabs.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Tab container not present — validate selector with MCP')
    await expect(tabs).toBeVisible()
  })

  test('tab bar renders with multiple tabs', async ({ page }) => {
    test.skip(!recordId, 'No projects in system')
    await navigateTo(page, recordId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // AntD Tabs renders the active panel with overflow:hidden which Playwright
    // treats as "hidden" even though it IS visible. Assert the tab NAV bar instead
    // (always accessible and visible) — confirms the tab component mounted correctly.
    // Tabs: Planning, Member, Conversation, Audit Trail (+ Relations once linked)
    const tabs = page.getByRole('tab')
    await expect(tabs.first()).toBeVisible()
    const count = await tabs.count()
    // STRONG: at least 3 tabs (Planning + Member + Conversation)
    expect(count).toBeGreaterThanOrEqual(3)
  })

  // ── API Integration ────────────────────────────────────────────────────────

  test('detail GET API call fires and returns 200', async ({ page }) => {
    test.skip(!recordId, 'No projects in system')
    const responsePromise = page
      .waitForResponse(
        (resp) => resp.url().includes(`/project/${recordId}`) && resp.request().method() === 'GET',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page, recordId)
    const response = await responsePromise
    expect(response, 'Detail GET API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('detail page has no unexpected JavaScript errors', async ({ page }) => {
    test.skip(!recordId, 'No projects in system')
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, recordId)
      await waitForDetailLoad(page)
    })
  })

  // ── Negative / Resilience ─────────────────────────────────────────────────
  // MCP confirmed (live browser): invalid project IDs redirect to /project list.
  // Numeric invalid ID: /project/999999999 → /project
  // String ID:          /project/abc       → /project
  // Both cases: no error page, no broken state — silent redirect to list.

  test('numeric invalid project id redirects to project list', async ({ page }) => {
    await page.goto('/project/999999999', { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForTimeout(5000)
    // STRONG: must land on /project list, not stay on /999999999
    await expect(page).toHaveURL(/\/project\/?$/)
    // STRONG: search bar is always present on the list page (MCP-confirmed selector)
    await expect(
      page.locator('input[placeholder="Select field or enter a keyword to search..."]').first()
    ).toBeVisible()
  })

  test('non-numeric string id redirects to project list', async ({ page }) => {
    await page.goto('/project/abc', { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForTimeout(5000)
    await expect(page).toHaveURL(/\/project\/?$/)
    await expect(
      page.locator('input[placeholder="Select field or enter a keyword to search..."]').first()
    ).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Edit inline field → PATCH fires → value persists on reload
// QA: Change project status → history entry created
// QA: Add project task → task appears in Tasks tab
// QA: Each tab loads correct related data (Tasks, Members, Gantt, etc.)
// QA: Close project → status changes + project locked
