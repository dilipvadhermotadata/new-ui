import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  ensureProjectExists,
} from './project.fixture'

/**
 * EDIT PLANNING PAGE TESTS — Dev Owned
 * Route: /project/edit/:id  →  edit-planning.vue (Gantt / planning view)
 *
 * MCP-confirmed selectors (live snapshot via browser_snapshot):
 *   - Title text: "Edit Planning - PRJ-{n}: {name}"
 *   - Back link: link "Back" → /project/:id
 *   - Toolbar buttons: Import Planning, Add Task, Add Summary Task, Add Milestone, Refresh
 *   - Required fields: Project Start Date *, Project End Date *
 */
test.describe('Project — Edit Planning (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let projectId = null

  test('ensure a project record exists', async ({ page }) => {
    projectId = await ensureProjectExists(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('edit-planning page loads at correct URL', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, `edit/${projectId}`)
    await expect(page).toHaveURL(new RegExp(`/project/edit/${projectId}`))
  })

  test('page title contains project ID and name', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, `edit/${projectId}`)
    const title = page.getByText(/Edit Planning - PRJ-\d+/).first()
    await expect(title).toBeVisible()
  })

  test('back link navigates to project detail', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, `edit/${projectId}`)
    const backLink = page.getByRole('link', { name: 'Back' }).first()
    await expect(backLink).toBeVisible()
    await expect(backLink).toHaveAttribute('href', new RegExp(`/project/${projectId}`))
  })

  // ── Toolbar — MCP-confirmed buttons ───────────────────────────────────────

  test('"Add Task" button is visible and enabled', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, `edit/${projectId}`)
    const btn = page.getByRole('button', { name: 'Add Task' }).first()
    await expect(btn).toBeVisible()
    await expect(btn).toBeEnabled()
  })

  test('"Add Summary Task" button is visible and enabled', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, `edit/${projectId}`)
    const btn = page.getByRole('button', { name: 'Add Summary Task' }).first()
    await expect(btn).toBeVisible()
    await expect(btn).toBeEnabled()
  })

  test('"Add Milestone" button is visible and enabled', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, `edit/${projectId}`)
    const btn = page.getByRole('button', { name: 'Add Milestone' }).first()
    await expect(btn).toBeVisible()
    await expect(btn).toBeEnabled()
  })

  test('"Import Planning" button is visible', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, `edit/${projectId}`)
    const btn = page.getByRole('button', { name: 'Import Planning' }).first()
    await expect(btn).toBeVisible()
  })

  // ── Form Validation Surface ────────────────────────────────────────────────

  test('Project Start Date and End Date are required (asterisk visible)', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, `edit/${projectId}`)
    // MCP confirmed: both date fields carry the required (*) marker
    const requiredMarkers = page.locator('.ant-form-item-required, label:has-text("*")')
    const count = await requiredMarkers.count()
    // STRONG: at least 2 required markers (start date + end date)
    expect(count).toBeGreaterThanOrEqual(2)
  })

  // ── Console Hygiene ────────────────────────────────────────────────────────

  test('edit-planning page has no unexpected JavaScript errors', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await assertNoJsErrors(page, () => navigateTo(page, `edit/${projectId}`))
  })

  // ── Negative / Resilience ─────────────────────────────────────────────────
  // MCP confirmed (live browser): /project/edit/999999999 does NOT redirect —
  // it renders the page with title "Edit Planning - undefined: undefined".
  // This is a BUG. These tests document and pin the correct expected behavior.

  test('invalid id on edit-planning: title must not show "undefined"', async ({ page }) => {
    // BUG: /project/edit/999999999 renders "Edit Planning - undefined: undefined"
    // instead of redirecting. Fix: redirect to /project (same as detail invalid ID).
    await page.goto('/project/edit/999999999', { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForTimeout(5000)
    const bodyText = await page.locator('body').textContent().catch(() => '')
    expect(
      bodyText.includes('undefined: undefined'),
      'edit-planning with invalid id must not render "undefined: undefined"',
    ).toBeFalsy()
  })

  test('invalid id on edit-planning: redirects to project list', async ({ page }) => {
    // BUG: currently stays on /project/edit/999999999 — should redirect to /project.
    await page.goto('/project/edit/999999999', { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForTimeout(5000)
    await expect(page).toHaveURL(/\/project\/?$/)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Add Task → fill name + dates → task appears in Gantt list
// QA: Add Milestone → verify milestone bar renders in Gantt chart
// QA: Drag task bar → dates update
// QA: Update button with valid dates → saves + back to detail
// QA: Import Planning CSV → tasks populated from file
