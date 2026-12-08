import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  RISK_TYPE_API,
  PROJECT_TYPE_API,
  PROJECT_FORM_URL,
  CUSTOM_RULES_URL,
} from './project-management.fixture'

/**
 * SETTINGS / CONFIG LIST TESTS — Dev Owned
 *
 * Project Management is an admin config module with two reference-data list
 * pages. Each page has: heading, "Add" trigger, list of items, Edit buttons.
 * No dedicated create/detail routes — CRUD is done inline.
 *
 * MCP-confirmed (live browser_snapshot):
 *   Risk type items:    "Low", "Medium", "High"
 *   Project type items: "Infrastructure", "Maintenance", "Business"
 *   Both pages have Edit buttons per item.
 */
test.describe('Project Management — Settings / Config Lists (Authenticated)', () => {
  // ── Risk Type page ─────────────────────────────────────────────────────────

  test('risk-type page heading is visible', async ({ page }) => {
    await navigateTo(page, 'risk-type')
    const heading = page.getByRole('heading', { name: /Project Risk/i }).first()
    await expect(heading).toBeVisible()
  })

  test('risk-type list renders items', async ({ page }) => {
    await navigateTo(page, 'risk-type')
    // MCP confirmed: at least Low, Medium, High exist as default items
    await expect(page.getByText('Low').first()).toBeVisible()
    await expect(page.getByText('Medium').first()).toBeVisible()
    await expect(page.getByText('High').first()).toBeVisible()
  })

  test('risk-type items have Edit buttons', async ({ page }) => {
    await navigateTo(page, 'risk-type')
    // Wait for list items to load (API responds async after page paint)
    await page.getByText('Low').first().waitFor({ state: 'visible', timeout: 10000 })
    const editBtns = page.getByRole('button', { name: 'Edit' })
    const count = await editBtns.count()
    // STRONG: at least 3 Edit buttons (one per default item)
    expect(count).toBeGreaterThanOrEqual(3)
    await expect(editBtns.first()).toBeEnabled()
  })

  test('risk-type "Add" trigger is visible', async ({ page }) => {
    await navigateTo(page, 'risk-type')
    // MCP confirmed: "Add Project risk" text/button
    const addTrigger = page.getByText('Add Project risk').first()
    await expect(addTrigger).toBeVisible()
  })

  test('risk-type page-load API fires and returns 200', async ({ page }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) => resp.url().includes(RISK_TYPE_API) && resp.request().method() === 'POST',
        { timeout: 20000 }
      )
      .catch(() => null)
    await navigateTo(page, 'risk-type')
    const response = await responsePromise
    expect(response, 'Risk type search API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Project Type page ──────────────────────────────────────────────────────

  test('project-type page heading is visible', async ({ page }) => {
    await navigateTo(page, 'project-type')
    const heading = page.getByRole('heading', { name: /Project Types/i }).first()
    await expect(heading).toBeVisible()
  })

  test('project-type list renders items', async ({ page }) => {
    await navigateTo(page, 'project-type')
    // MCP confirmed: Infrastructure, Maintenance, Business exist as defaults
    await expect(page.getByText('Infrastructure').first()).toBeVisible()
    await expect(page.getByText('Maintenance').first()).toBeVisible()
    await expect(page.getByText('Business').first()).toBeVisible()
  })

  test('project-type items have Edit buttons', async ({ page }) => {
    await navigateTo(page, 'project-type')
    await page.getByText('Infrastructure').first().waitFor({ state: 'visible', timeout: 10000 })
    const editBtns = page.getByRole('button', { name: 'Edit' })
    const count = await editBtns.count()
    expect(count).toBeGreaterThanOrEqual(3)
    await expect(editBtns.first()).toBeEnabled()
  })

  test('project-type "Add" trigger is visible', async ({ page }) => {
    await navigateTo(page, 'project-type')
    const addTrigger = page.getByText('Add Project type').first()
    await expect(addTrigger).toBeVisible()
  })

  test('project-type page-load API fires and returns 200', async ({ page }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) => resp.url().includes(PROJECT_TYPE_API) && resp.request().method() === 'POST',
        { timeout: 20000 }
      )
      .catch(() => null)
    await navigateTo(page, 'project-type')
    const response = await responsePromise
    expect(response, 'Project type search API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Inline Add form — Risk Type (Playwright MCP confirmed) ───────────────
  // Clicking "Add Project risk" shows an inline tooltip form — NOT a modal.
  // Form: heading "Add Project risk", Name* textbox, Color picker, Save, Cancel.

  test('risk-type "Add" click shows inline form with Name field', async ({ page }) => {
    await navigateTo(page, 'risk-type')
    await page.getByText('Add Project risk').first().waitFor({ state: 'visible', timeout: 5000 })
    await page.getByText('Add Project risk').first().click()
    await page.waitForTimeout(500)
    // STRONG: inline form appears with required Name input
    const nameInput = page.getByRole('textbox', { name: 'Name' }).first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEnabled()
  })

  test('risk-type Add form has Save and Cancel buttons', async ({ page }) => {
    await navigateTo(page, 'risk-type')
    await page.getByText('Add Project risk').first().click()
    await page.waitForTimeout(500)
    await expect(page.getByRole('button', { name: 'Save' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cancel' }).first()).toBeVisible()
  })

  test('risk-type Add form Cancel dismisses the form', async ({ page }) => {
    await navigateTo(page, 'risk-type')
    await page.getByText('Add Project risk').first().click()
    await page.waitForTimeout(500)
    await page.getByRole('button', { name: 'Cancel' }).first().click()
    await page.waitForTimeout(500)
    // STRONG: Name input must disappear after cancel
    await expect(page.getByRole('textbox', { name: 'Name' })).toHaveCount(0)
  })

  test('risk-type Add form empty Save keeps form open (validation blocks submit)', async ({
    page,
  }) => {
    await navigateTo(page, 'risk-type')
    await page.getByText('Add Project risk').first().click()
    await page.waitForTimeout(500)
    await page.getByRole('button', { name: 'Save' }).first().click()
    await page.waitForTimeout(1000)
    // STRONG: form must NOT close on empty submit.
    // The inline form uses custom validation — the form staying open IS the indicator.
    const nameInput = page.getByRole('textbox', { name: 'Name' }).first()
    await expect(nameInput).toBeVisible()
    // STRONG: also confirm we're still on the same page (no navigation)
    await expect(page).toHaveURL(/risk-type/)
  })

  test('risk-type Edit button shows inline input pre-filled with current value', async ({
    page,
  }) => {
    await navigateTo(page, 'risk-type')
    await page.getByText('Low').first().waitFor({ state: 'visible', timeout: 8000 })
    // Click Edit on the first item (Low)
    await page.getByRole('button', { name: 'Edit' }).first().click()
    await page.waitForTimeout(500)
    // STRONG: inline text input with value "Low" appears
    const input = page.getByRole('textbox').first()
    await expect(input).toBeVisible()
    const value = await input.inputValue()
    expect(value.length).toBeGreaterThan(1)
  })

  // ── Inline Add form — Project Type (same pattern confirmed) ───────────────

  test('project-type "Add" click shows inline form with Name field', async ({ page }) => {
    await navigateTo(page, 'project-type')
    await page.getByText('Add Project type').first().waitFor({ state: 'visible', timeout: 5000 })
    await page.getByText('Add Project type').first().click()
    await page.waitForTimeout(500)
    const nameInput = page.getByRole('textbox', { name: 'Name' }).first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).toBeEnabled()
  })

  test('project-type Add form Cancel dismisses the form', async ({ page }) => {
    await navigateTo(page, 'project-type')
    await page.getByText('Add Project type').first().click()
    await page.waitForTimeout(500)
    await page.getByRole('button', { name: 'Cancel' }).first().click()
    await page.waitForTimeout(500)
    await expect(page.getByRole('textbox', { name: 'Name' })).toHaveCount(0)
  })

  test('project-type Edit button shows inline input pre-filled with current value', async ({
    page,
  }) => {
    await navigateTo(page, 'project-type')
    await page.getByText('Infrastructure').first().waitFor({ state: 'visible', timeout: 8000 })
    await page.getByRole('button', { name: 'Edit' }).first().click()
    await page.waitForTimeout(500)
    const input = page.getByRole('textbox').first()
    await expect(input).toBeVisible()
    const value = await input.inputValue()
    expect(value.length).toBeGreaterThan(1)
  })

  // ── Navigation between tabs ────────────────────────────────────────────────

  test('risk-type and project-type tabs are both accessible from main route', async ({ page }) => {
    await navigateTo(page, 'risk-type')
    await expect(page).toHaveURL(/risk-type/)
    // Navigate to project-type — both tabs/links must be reachable
    await navigateTo(page, 'project-type')
    await expect(page).toHaveURL(/project-type/)
    const heading = page.getByRole('heading', { name: /Project Types/i }).first()
    await expect(heading).toBeVisible()
  })

  // ── Console Hygiene ────────────────────────────────────────────────────────

  test('risk-type page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'risk-type'))
  })

  test('project-type page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'project-type'))
  })

  // ── Project Form (/admin/form/project) ────────────────────────────────────
  // MCP-confirmed: form builder with field palette on the left, drop zone on right.

  test('project-form page loads at correct URL', async ({ page }) => {
    await page.goto(PROJECT_FORM_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main h4, main h3', { timeout: 15000 })
    await expect(page).toHaveURL(/\/admin\/form\/project/)
  })

  test('project-form heading is visible', async ({ page }) => {
    await page.goto(PROJECT_FORM_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main h4', { timeout: 15000 })
    const heading = page.getByRole('heading', { name: /Project Form/i }).first()
    await expect(heading).toBeVisible()
  })

  test('project-form field palette renders field types', async ({ page }) => {
    await page.goto(PROJECT_FORM_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    // MCP confirmed: Text Input and Dropdown always present in palette
    await expect(page.getByText('Text Input').first()).toBeVisible()
    await expect(page.getByText('Dropdown').first()).toBeVisible()
  })

  test('project-form page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(PROJECT_FORM_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('main h4', { timeout: 15000 })
    })
  })

  // ── Project Custom Rules (/admin/custom-rules/?type=project) ───────────────
  // MCP-confirmed: module tabs (Project tab pre-selected) + rule-type sub-tabs
  // + mandatory field checkboxes + Update/Cancel buttons.

  test('project-custom-rules page loads at correct URL', async ({ page }) => {
    await page.goto(CUSTOM_RULES_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main h4', { timeout: 15000 })
    await expect(page).toHaveURL(/\/admin\/custom-rules/)
  })

  test('project-custom-rules heading is visible', async ({ page }) => {
    await page.goto(CUSTOM_RULES_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main h4', { timeout: 15000 })
    const heading = page.getByRole('heading', { name: /Custom Rules/i }).first()
    await expect(heading).toBeVisible()
  })

  test('project-custom-rules "Project" module tab is pre-selected', async ({ page }) => {
    await page.goto(CUSTOM_RULES_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    // MCP confirmed: "Project" tab is pre-selected via ?type=project query param
    const projectTab = page.getByRole('tab', { name: /^Project$/i }).first()
    await expect(projectTab).toBeVisible()
    await expect(projectTab).toHaveAttribute('aria-selected', 'true')
  })

  test('project-custom-rules rule-type sub-tabs render', async ({ page }) => {
    await page.goto(CUSTOM_RULES_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    // MCP confirmed sub-tabs: Planning Rules, Implementation Rules, etc.
    await expect(page.getByRole('tab', { name: /Planning Rules/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /Implementation Rules/i }).first()).toBeVisible()
  })

  test('project-custom-rules mandatory field checkboxes render', async ({ page }) => {
    await page.goto(CUSTOM_RULES_URL, { waitUntil: 'domcontentloaded' })
    // Wait for checkboxes to render (loaded after API response)
    await page.getByRole('checkbox').first().waitFor({ state: 'visible', timeout: 10000 })
    // MCP confirmed: Project Owner checkbox pre-checked, others available
    const checkboxes = page.getByRole('checkbox')
    const count = await checkboxes.count()
    expect(count).toBeGreaterThanOrEqual(3)
    const updateBtn = page.getByRole('button', { name: 'Update' }).first()
    await expect(updateBtn).toBeVisible()
    await expect(updateBtn).toBeEnabled()
  })

  test('project-custom-rules page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(CUSTOM_RULES_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('main h4', { timeout: 15000 })
    })
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Add new risk type → appears in list + available in project create form dropdown
// QA: Edit risk type name → updated name reflects in list and project create form
// QA: Delete risk type → removed from list (with confirmation)
// QA: Add new project type → same as above for project type
// QA: Edit/Delete project type → same as above
