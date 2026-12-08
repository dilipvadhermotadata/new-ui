import { test, expect } from '@playwright/test'
import { PRIMARY_TYPE, navigateToEdit, editUrl } from './user-groups.fixture'

/**
 * USER GROUPS — EDIT FORM / :id ROUTE (Dev Owned)
 * Happy Path + API Integration + Negative / Resilience.
 *
 * The `:id` route IS the detail route — it renders the editable UserGroupForm
 * pre-filled from GET /<type>/group/:id (there is no read-only view). Captured
 * live for technician id=1:
 *   header        "Edit Technician Group"
 *   submit  #create-update-btn  "Update"
 *   name field    pre-filled "Network Operations Group"
 *   invalid id    /admin/user-groups/technician/999999999 → redirect /404
 */
const EXISTING_ID = 1

test.describe('User Groups — Edit form (Authenticated)', () => {
  test('detail GET API returns 200 for an existing group', async ({ page }) => {
    const respPromise = page.waitForResponse(
      (r) =>
        new RegExp(`/${PRIMARY_TYPE}/group/${EXISTING_ID}(\\?|$)`).test(r.url()) &&
        r.request().method() === 'GET',
      { timeout: 20000 }
    )
    await navigateToEdit(page, EXISTING_ID, PRIMARY_TYPE)
    const resp = await respPromise
    expect(resp.status()).toBe(200)
  })

  test('edit form pre-fills the name and shows the Update action', async ({ page }) => {
    await navigateToEdit(page, EXISTING_ID, PRIMARY_TYPE)
    await expect(page.locator('.page-header')).toContainText(/edit technician group/i)
    const nameInput = page.locator('#name-input input').first()
    await expect(nameInput).toBeVisible()
    await expect(nameInput).not.toHaveValue('')
    await expect(page.locator('#create-update-btn')).toContainText(/update/i)
  })

  // ── Negative / Resilience (Industry Standard) ─────────────────────────────

  test('an invalid id does NOT render a group — it redirects to /404', async ({ page }) => {
    await page.goto(editUrl(999999999, PRIMARY_TYPE))
    await page.waitForLoadState('domcontentloaded')
    await page.waitForTimeout(2500)
    expect(new URL(page.url()).pathname).toBe('/404')
    // STRONG negative: the editable form must NOT be present for a bogus id.
    await expect(page.locator('#name-input input')).toHaveCount(0)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Edit name + save → PATCH /<type>/group/:id → change persists on reload
// QA: Add/remove technicians → membership reflected on the group
// QA: Requester group → edit qualifications → preview reflects the new criteria
// QA: Concurrent edit conflict handling
