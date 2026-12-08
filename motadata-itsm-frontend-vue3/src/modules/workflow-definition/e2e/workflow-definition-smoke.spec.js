import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, WORKFLOW_DEFINITION_CREATE_URL } from './workflow-definition.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Admin module: /admin/workflow-definition
 */
test.describe('Workflow Definition — Smoke (Authenticated)', () => {
  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/workflow-definition\/?$/)
  })

  test('list page main renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('browser refresh on list page stays at correct URL', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/workflow-definition/)
  })

  test('create page loads at correct URL', async ({ page }) => {
    await page.goto(WORKFLOW_DEFINITION_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/workflow-definition\/create/)
  })

  test('create page has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(WORKFLOW_DEFINITION_CREATE_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2000)
    })
  })

  test('browser refresh on create page stays at correct URL', async ({ page }) => {
    await page.goto(WORKFLOW_DEFINITION_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(/\/admin\/workflow-definition\/create/)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create workflow definition → verify appears in list
// QA: Edit workflow definition → verify changes persist
// QA: Delete workflow definition → confirmation + removed from list
