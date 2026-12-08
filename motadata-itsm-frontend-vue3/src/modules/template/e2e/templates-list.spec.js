import { test, expect } from '@playwright/test'
import {
  TYPES,
  PRIMARY_TYPE,
  navigateToList,
  listApi,
  createTemplateButton,
  moduleTabs,
  firstTemplateLink,
} from './templates.fixture'
import { TemplatesListPage } from './TemplatesListPage'

/**
 * TEMPLATES — LIST VIEW (Dev Owned)
 * Happy Path + API Integration + Navigation.
 *
 * The list is exercised across ALL FOUR types. The page-load API
 * (POST /<type>/template/search/byqual) must return 200 and the structural
 * chrome (create entry, module tabs, column headers) must render for every
 * type. Row-dependent assertions run only on the primary type (seeded data).
 */
test.describe('Templates — List: API integration (Authenticated)', () => {
  for (const type of TYPES) {
    test(`[${type}] page-load search API returns 200`, async ({ page }) => {
      const respPromise = page.waitForResponse(
        (r) => r.url().includes(listApi(type)) && r.request().method() === 'POST',
        { timeout: 20000 }
      )
      await navigateToList(page, type)
      const resp = await respPromise
      expect(resp.status()).toBe(200)
    })
  }
})

test.describe('Templates — List: structure renders per type (Authenticated)', () => {
  for (const type of TYPES) {
    test(`[${type}] create entry, module tabs and column headers render`, async ({ page }) => {
      await navigateToList(page, type)
      await expect(createTemplateButton(page)).toBeVisible()
      await expect(moduleTabs(page)).toHaveCount(4)
      const head = page.locator('table thead, table tr').first()
      await expect(head).toContainText(/name/i)
      await expect(head).toContainText(/actions/i)
    })
  }
})

test.describe('Templates — List: data + navigation (Authenticated)', () => {
  test('seeded type shows at least one template row', async ({ page }) => {
    const list = new TemplatesListPage(page)
    await navigateToList(page, PRIMARY_TYPE)
    await list.waitForList()
    // PRIMARY_TYPE is seeded — at least one real row must render.
    expect(await list.rows.count()).toBeGreaterThan(0)
    await expect(list.paginationSummary).toContainText(/Showing\s+\d+/i)
  })

  test('clicking a template row navigates to the edit (:id) route', async ({ page }) => {
    await navigateToList(page, PRIMARY_TYPE)
    const link = firstTemplateLink(page)
    await expect(link).toBeVisible()
    await link.click()
    await expect(page).toHaveURL(/\/admin\/templates\/\d+\?type=request/)
    // STRONG: the edit form must actually render, not just the URL change.
    await expect(page.locator('#create-btn')).toBeVisible()
  })

  test('"Create Template" navigates to the create form', async ({ page }) => {
    await navigateToList(page, PRIMARY_TYPE)
    await createTemplateButton(page).click()
    await expect(page).toHaveURL(/\/admin\/templates\/create\?type=request/)
    await expect(page.locator('#template-name')).toBeVisible()
  })

  test('switching the module tab re-scopes the list to that type', async ({ page }) => {
    const list = new TemplatesListPage(page)
    await navigateToList(page, PRIMARY_TYPE)
    await list.waitForList()
    await list.switchModule('Problem')
    await expect(page).toHaveURL(/\/admin\/templates\?type=problem/)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Toggle enable switch → disabled flag persists after reload
// QA: Delete a row → confirm dialog → row removed + count decremented
// QA: Duplicate icon → create form prefilled "Copy of <name>"
// QA: Verify each seeded template's field values match the backend record
