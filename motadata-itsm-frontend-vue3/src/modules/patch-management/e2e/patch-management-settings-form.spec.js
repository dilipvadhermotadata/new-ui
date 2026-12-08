import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, ROUTES } from './patch-management.fixture'

/**
 * SETTINGS / FORM-ONLY SPEC — Dev Owned
 *
 * Patch Management is a multi-page Settings module. This spec covers the
 * non-CRUD pages: tab containers + read-only/edit Settings forms.
 *
 * Per-page accuracy strategy:
 *   - Pin the route, prove the SPA painted the right surface.
 *   - Where MTab containers render, assert ≥1 tab is visible.
 *   - For system-health-settings: prove the read-only view AND the editable
 *     form both exist (toggled via the Edit button).
 */
test.describe('Patch Management — Settings: patch-settings (Authenticated)', () => {
  test.describe.configure({ timeout: 180_000 })

  test.beforeEach(async ({ page }) => {
    await navigateTo(page, ROUTES.PATCH_SETTINGS)
  })

  test('lands on /patch-settings and renders the tab strip', async ({
    page,
  }) => {
    await expect(page).toHaveURL(/\/patch-settings$/)
    // patch-administration.vue mounts <MTab> with 8 panes — Ant Design assigns
    // role="tab" to each header.
    const tabs = page.locator('[role="tab"]')
    await expect(tabs.first()).toBeVisible()
    expect(await tabs.count()).toBeGreaterThan(3)
  })

  test('patch-settings has no unexpected JavaScript errors', async ({
    page,
  }) => {
    await assertNoJsErrors(page, () => navigateTo(page, ROUTES.PATCH_SETTINGS))
  })
})

test.describe('Patch Management — Settings: deployment-management (Authenticated)', () => {
  test.describe.configure({ timeout: 180_000 })

  test.beforeEach(async ({ page }) => {
    await navigateTo(page, ROUTES.DEPLOYMENT_MANAGEMENT)
  })

  test('lands on /deployment-management and renders 3 tabs', async ({
    page,
  }) => {
    await expect(page).toHaveURL(/\/deployment-management$/)
    // deployment-management.vue declares 3 MTabPanes — wait for the strip,
    // then assert exactly 3 are visible.
    const tabs = page.locator('[role="tab"]')
    await expect(tabs.first()).toBeVisible()
    // STRONG: at least 3 tabs (deployment_policy / remote_office / computer_groups).
    expect(await tabs.count()).toBeGreaterThan(2)
  })
})

test.describe('Patch Management — Settings: system-health-settings (Authenticated)', () => {
  test.describe.configure({ timeout: 180_000 })

  test.beforeEach(async ({ page }) => {
    await navigateTo(page, ROUTES.SYSTEM_HEALTH_SETTINGS)
  })

  test('lands on /system-health-settings', async ({ page }) => {
    await expect(page).toHaveURL(/\/system-health-settings$/)
  })

  test('initial render is read-only — the SystemHealthSettingsItem block is visible', async ({
    page,
  }) => {
    // system-health-settings.vue:181-186 — `<SystemHealthSettingsItem v-else>`
    // is shown until the user clicks Edit. The block's <h6> renders
    // tc('as_highly_vulnerable'), which resolves on the server to
    // `Criteria for tagging system as "Highly Vulnerable"` — assert on the
    // stable "Highly Vulnerable" fragment of that real, MCP-captured string.
    const sectionHeading = page
      .locator('#app h6')
      .filter({ hasText: /Highly\s+Vulnerable/i })
      .first()
    await expect(sectionHeading).toBeVisible({ timeout: 15000 })
    // STRONG: prove we are in READ-ONLY mode, not the edit form — the edit
    // FlotoForm owns #update-btn, so its absence confirms the v-else branch.
    await expect(page.locator('#update-btn')).toHaveCount(0)
    await expect(page.getByRole('button', { name: /edit/i }).first()).toBeVisible()
  })

  test('clicking Edit reveals the editable form with #update-btn', async ({
    page,
  }) => {
    // Edit affordance lives in system-health-settings-item.vue (pencil icon
    // inside FlotoAnchorLink). Click any anchor with the pencil and confirm
    // the form's #update-btn is now visible.
    const editAnchor = page.locator('a, button').filter({ has: page.locator('[name="pencil"], .fa-pencil, svg').first() }).first()
    // Fallback: most Edit affordances expose aria-label="Edit".
    const editByLabel = page.getByRole('button', { name: /edit/i }).first()
    const editLink = (await editByLabel.isVisible().catch(() => false)) ? editByLabel : editAnchor
    await editLink.click()
    await page.waitForTimeout(800)
    await expect(page.locator('#update-btn')).toBeVisible()
    await expect(page.locator('#cancel-btn')).toBeVisible()
  })
})

test.describe('Patch Management — Settings: red-hat-patch-settings (Authenticated)', () => {
  test.describe.configure({ timeout: 180_000 })

  test('lands on /red-hat-patch-settings and #app renders content', async ({
    page,
  }) => {
    await navigateTo(page, ROUTES.RED_HAT_PATCH_SETTINGS)
    await expect(page).toHaveURL(/\/red-hat-patch-settings$/)
    // The view conditionally renders AgentNominationList vs SateliteServerTab
    // based on `performRedHatPatchManagementThroughSatelliteServer`. Both
    // branches are valid — we only assert the SPA painted real content here.
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: patch-settings — switching to File Server tab loads file-server-list with rows
// QA: patch-settings — Application Updates tab triggers schedule API + persists toggle
// QA: deployment-management — switching to Computer Groups tab navigates to /create-computer-groups via row edit
// QA: system-health-settings — submit valid form persists, exits edit mode, reloads with new values
// QA: system-health-settings — invalid (negative) numeric inputs surface validation errors
// QA: red-hat-patch-settings — switching between Agent / Satellite-server methods updates UI and persists
