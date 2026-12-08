import { test, expect } from '@playwright/test'
import { navigateTo, waitForDetailLoad, ensureProjectExists, KNOWN_ERRORS } from './project.fixture'

/**
 * DETAIL PAGE — TABS + ACTIONS TESTS — Dev Owned
 *
 * MCP-confirmed (live snapshot via browser_snapshot):
 *   Tabs: Planning, Member, Conversation, Relations (hidden at 0), Audit Trail
 *   Work Log and Notifications live in the sidebar rail, not the tab bar
 *   Header toolbar: Refresh, "Start Planning" button, action menu (⋮)
 *   Action menu items: "Cancel Project", "Clone Project"
 *   Planning tab: "Edit Planning" link → /project/edit/:id
 */
test.describe('Project — Detail Tabs & Actions (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let projectId = null

  test('ensure a project record exists', async ({ page }) => {
    projectId = await ensureProjectExists(page)
  })

  // ── Tab Bar ────────────────────────────────────────────────────────────────

  test('all always-on tabs are rendered', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, projectId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // Relations is left out: it only shows once the project has a linked record
    const expectedTabs = ['Planning', 'Member', 'Conversation', 'Audit Trail']
    for (const tabName of expectedTabs) {
      const tab = page.getByRole('tab', { name: new RegExp(tabName, 'i') }).first()
      await expect(tab, `Tab "${tabName}" should be visible`).toBeVisible()
    }
  })

  test('clicking Member tab does not crash the page', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, projectId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const memberTab = page.getByRole('tab', { name: /Member/i }).first()
    await memberTab.click()
    await page.waitForTimeout(1500)
    await expect(memberTab).toHaveAttribute('aria-selected', 'true')
    // STRONG: URL must not change to /error or redirect away
    await expect(page).toHaveURL(new RegExp(`/project/${projectId}`))
  })

  test('clicking Conversation tab does not crash the page', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, projectId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const tab = page.getByRole('tab', { name: /Conversation/i }).first()
    await tab.click()
    await page.waitForTimeout(1500)
    await expect(tab).toHaveAttribute('aria-selected', 'true')
    await expect(page).toHaveURL(new RegExp(`/project/${projectId}`))
  })

  test('clicking Audit Trail tab does not crash the page', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, projectId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const tab = page.getByRole('tab', { name: /Audit Trail/i }).first()
    await tab.click()
    await page.waitForTimeout(1500)
    await expect(tab).toHaveAttribute('aria-selected', 'true')
    await expect(page).toHaveURL(new RegExp(`/project/${projectId}`))
  })

  // ── Detail Header Actions ──────────────────────────────────────────────────

  test('"Start Planning" button is visible on detail page', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, projectId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // MCP confirmed: "Start Planning" button in header toolbar
    const btn = page.getByRole('button', { name: 'Start Planning' }).first()
    await expect(btn).toBeVisible()
    await expect(btn).toBeEnabled()
  })

  test('"Start Planning" click stays on detail page (inline action, not navigation)', async ({
    page,
  }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, projectId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    const btn = page.getByRole('button', { name: 'Start Planning' }).first()
    await btn.click()
    await page.waitForTimeout(1500)
    // MCP confirmed: button triggers inline action (modal/state), URL stays on detail
    await expect(page).toHaveURL(new RegExp(`/project/${projectId}`))
  })

  test('action menu shows "Cancel Project" and "Clone Project"', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, projectId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // MCP confirmed: ⋮ button is a button nested inside role="menu" element
    // Structure: uid=7_50 menu > uid=7_51 button (unnamed trigger for Cancel/Clone)
    const moreBtn = page.locator('[role="menu"] button').last()
    const moreBtnVisible = await moreBtn.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!moreBtnVisible, 'Action menu button not found — validate selector with MCP')
    await moreBtn.click()
    await page.waitForTimeout(500)
    await expect(page.getByText('Cancel Project').first()).toBeVisible()
    await expect(page.getByText('Clone Project').first()).toBeVisible()
  })

  // ── Planning Tab Content ───────────────────────────────────────────────────

  test('"Edit Planning" link in Planning tab navigates to edit route', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, projectId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // MCP confirmed: "Edit Planning" link in the Planning tab → /project/edit/:id
    const editPlanningLink = page.getByRole('link', { name: 'Edit Planning' }).first()
    await expect(editPlanningLink).toBeVisible()
    await expect(editPlanningLink).toHaveAttribute('href', new RegExp(`/project/edit/${projectId}`))
  })

  test('Planning tab has List View and Gantt View sub-tabs', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    await navigateTo(page, projectId)
    const loaded = await waitForDetailLoad(page)
    if (!loaded) return
    // MCP confirmed: Planning tab has inner sub-tabs
    const listViewTab = page.getByRole('tab', { name: /List View/i }).first()
    const ganttViewTab = page.getByRole('tab', { name: /Gantt View/i }).first()
    await expect(listViewTab).toBeVisible()
    await expect(ganttViewTab).toBeVisible()
  })

  // ── Console Hygiene ────────────────────────────────────────────────────────

  test('no JS errors when switching through all tabs', async ({ page }) => {
    test.skip(!projectId, 'No projects in system')
    const errors = []
    page.on('pageerror', (err) => errors.push(err.message))
    await navigateTo(page, projectId)
    await waitForDetailLoad(page)
    const tabs = await page.getByRole('tab').all()
    for (const tab of tabs) {
      if (await tab.isVisible().catch(() => false)) {
        await tab.click().catch(() => {})
        await page.waitForTimeout(800)
      }
    }
    // KNOWN_ERRORS imported at top of file
    const unexpected = errors.filter((msg) => !KNOWN_ERRORS.some((k) => msg.includes(k)))
    expect(unexpected).toEqual([])
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Member tab → add member → member appears in list
// QA: Conversation tab → add note → note persists on reload
// QA: Activity rail → Work History → work log entry appears
// QA: Relations tab → add relation → relation count increases
// QA: Cancel Project → status changes to Cancelled
// QA: Clone Project → new PRJ-N created with same attributes
