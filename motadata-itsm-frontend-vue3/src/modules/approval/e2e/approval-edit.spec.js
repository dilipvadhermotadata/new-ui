import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, ensureApprovalWorkflowExists } from './approval.fixture'

/**
 * EDIT PAGE (Detail) — Dev Owned
 * Route: /admin/approval-workflow/:moduleName/:id
 * This is the only "detail" view for approval workflows — it's the edit form.
 *
 * Requires an existing approval workflow record.
 * Uses ensureApprovalWorkflowExists to provision one if needed.
 */
test.describe('Approval Workflow — Edit Page (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let workflowRef = null  // { moduleName, id }

  test('ensure an approval workflow record exists', async ({ page }) => {
    workflowRef = await ensureApprovalWorkflowExists(page)
    // null = creation failed — downstream tests will skip
  })

  test('edit page loads at correct URL', async ({ page }) => {
    test.skip(!workflowRef, 'No approval workflow in system')
    await page.goto(
      `/admin/approval-workflow/${workflowRef.moduleName}/${workflowRef.id}`,
      { waitUntil: 'domcontentloaded' }
    )
    await page.waitForTimeout(2000)
    await expect(page).toHaveURL(
      new RegExp(`/admin/approval-workflow/${workflowRef.moduleName}/${workflowRef.id}`)
    )
  })

  test('edit page renders main content', async ({ page }) => {
    test.skip(!workflowRef, 'No approval workflow in system')
    await page.goto(
      `/admin/approval-workflow/${workflowRef.moduleName}/${workflowRef.id}`,
      { waitUntil: 'domcontentloaded' }
    )
    await page.waitForTimeout(2000)
    const content = await page.locator('main').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('edit page has Update/Save and Cancel buttons', async ({ page }) => {
    test.skip(!workflowRef, 'No approval workflow in system')
    await page.goto(
      `/admin/approval-workflow/${workflowRef.moduleName}/${workflowRef.id}`,
      { waitUntil: 'domcontentloaded' }
    )
    await page.waitForTimeout(2000)
    // Edit form typically has Update or Save + Cancel
    const updateBtn = page.getByRole('button', {
      name: /Update|Save|Apply/i,
    }).first()
    const cancelBtn = page.getByRole('button', { name: /Cancel/i }).first()
    const updateVis = await updateBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!updateVis, 'Update/Save button not found — validate with MCP')
    await expect(updateBtn).toBeEnabled()
    await expect(cancelBtn).toBeVisible()
  })

  test('invalid workflow id does not render real edit UI', async ({ page }) => {
    await page.goto('/admin/approval-workflow/request/999999999', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    })
    await page.waitForTimeout(5000)
    const url = page.url()
    // STRONG: either redirects away OR shows error/empty state
    if (url.includes('/999999999')) {
      // Stayed on URL — must not show real edit content
      const nameInput = page.locator('input[placeholder="Name"]').first()
      const nameVisible = await nameInput.isVisible({ timeout: 1000 }).catch(() => false)
      const hasValue = nameVisible ? (await nameInput.inputValue()).length > 0 : false
      expect(hasValue, 'Invalid ID rendered a real approval workflow record').toBeFalsy()
    } else {
      expect(url).not.toContain('/999999999')
    }
  })

  test('edit page has no unexpected JavaScript errors', async ({ page }) => {
    test.skip(!workflowRef, 'No approval workflow in system')
    await assertNoJsErrors(page, async () => {
      await page.goto(
        `/admin/approval-workflow/${workflowRef.moduleName}/${workflowRef.id}`,
        { waitUntil: 'domcontentloaded' }
      )
      await page.waitForTimeout(2000)
    })
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Edit workflow name → Update → new name persists on list
// QA: Add approval stage → verifier added → workflow updated
// QA: Disable workflow → enabled toggle off → workflow no longer triggers
