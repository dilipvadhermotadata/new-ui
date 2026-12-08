import { test, expect } from '@playwright/test'
import { PRIMARY_TYPE, navigateToEdit, editUrl } from './templates.fixture'

/**
 * TEMPLATES — EDIT FORM / :id ROUTE (Dev Owned)
 * Happy Path + API Integration + Negative / Resilience.
 *
 * The `:id` route IS the detail route — it renders the editable TemplateForm
 * pre-filled from GET /<type>/template/:id (there is no read-only view). Captured
 * live for id=1 (request):
 *   header        "Edit Request Template"
 *   submit  #create-btn  "Update"
 *   name field    pre-filled "Major Incident"
 *   form tabs     "Request Field" + "Tasks"   (Tasks present only in edit mode)
 *   invalid id    /admin/templates/999999999 → redirect /404
 */
const EXISTING_ID = 1

test.describe('Templates — Edit form (Authenticated)', () => {
  test('detail GET API returns 200 for an existing template', async ({ page }) => {
    const respPromise = page.waitForResponse(
      (r) =>
        new RegExp(`/${PRIMARY_TYPE}/template/${EXISTING_ID}(\\?|$)`).test(r.url()) &&
        r.request().method() === 'GET',
      { timeout: 20000 }
    )
    await navigateToEdit(page, EXISTING_ID, PRIMARY_TYPE)
    const resp = await respPromise
    expect(resp.status()).toBe(200)
  })

  test('edit form pre-fills the name and shows the Update action', async ({ page }) => {
    await navigateToEdit(page, EXISTING_ID, PRIMARY_TYPE)
    await expect(page.locator('.page-header')).toContainText(/edit request template/i)
    const nameInput = page.locator('#template-name input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).not.toHaveValue('')
    await expect(page.locator('#create-btn')).toContainText(/update/i)
  })

  test('edit mode exposes the Tasks tab (absent in create mode)', async ({ page }) => {
    await navigateToEdit(page, EXISTING_ID, PRIMARY_TYPE)
    const tabs = page.locator('.ant-tabs-tab')
    await tabs.first().waitFor({ state: 'visible', timeout: 15000 })
    await expect(tabs.filter({ hasText: /tasks/i })).toHaveCount(1)
  })

  // ── Negative / Resilience (Industry Standard) ─────────────────────────────

  test('an invalid id does NOT render a template — it redirects to /404', async ({ page }) => {
    await page.goto(editUrl(999999999, PRIMARY_TYPE))
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(2500)
    expect(new URL(page.url()).pathname).toBe('/404')
    // STRONG negative: the editable form must NOT be present for a bogus id.
    await expect(page.locator('#template-name input')).toHaveCount(0)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Edit name + save → PATCH /<type>/template/:id → change persists on reload
// QA: Tasks tab → add/edit/bulk-update task → reflected on the parent template
// QA: Concurrent edit conflict handling
// QA: Field-level permission gating per role within the form
