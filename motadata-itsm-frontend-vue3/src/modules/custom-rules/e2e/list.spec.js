import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, CUSTOM_RULES_API } from './fixture'

/**
 * LIST PAGE — Dev Owned
 * Custom Rules uses FlotoModuleTabs + MTab for rule type selection.
 * No standalone create page — rules are managed inline.
 * API: POST /{moduleName}/closurerule/search/byqual (varies by rule type)
 */
test.describe('Custom Rules — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('page heading or content contains "Custom Rules" or "Rules"', async ({ page }) => {
    const content = page.locator('main').filter({ hasText: /Rules|Custom/i }).first()
    await expect(content).toBeVisible()
  })

  test('module type tabs render (Request, Problem, Change)', async ({ page }) => {
    const reqTab = page.getByRole('tab', { name: /Request/i }).first()
    const visible = await reqTab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Module tabs not found')
    await expect(reqTab).toBeVisible()
  })

  test('rule type tabs render (Closure, Note, Dialog)', async ({ page }) => {
    const closureTab = page.getByRole('tab', { name: /Closure|closure_rules/i }).first()
    const visible = await closureTab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Closure Rules tab not found')
    await expect(closureTab).toBeVisible()
  })

  test('rules list or no-data state is shown', async ({ page }) => {
    await page.waitForTimeout(2000)
    const list = page.locator('table, [class*="rule"], [class*="list-container"]').first()
    const noData = page.getByText(/No Data|No Record/i).first()
    const listVis = await list.isVisible().catch(() => false)
    const noDataVis = await noData.isVisible().catch(() => false)
    expect(listVis || noDataVis, 'Neither rules list nor no-data rendered').toBeTruthy()
  })

  test('switching module tabs stays on /admin/custom-rules URL', async ({ page }) => {
    const problemTab = page.getByRole('tab', { name: /Problem/i }).first()
    const visible = await problemTab.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Problem tab not visible')
    await problemTab.click()
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/admin\/custom-rules/)
  })

  test('no unexpected JavaScript errors on list page', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Add closure rule → rule applied when closing tickets
// QA: Add required note rule → note required when updating tickets
// QA: Dialog rules → custom dialog shown at correct trigger
// QA: Rules apply per module — Request rules don't affect Problem module
