import { test, expect } from '@playwright/test'
import { PRIMARY_TYPE, navigateToEdit, editUrl } from './users.fixture'

/**
 * USERS — EDIT FORM / :id ROUTE (Dev Owned)
 * Happy Path + API Integration + Negative / Resilience.
 *
 * The `:id` route IS the detail route — it renders the editable UserForm
 * pre-filled from GET /<type>/:id (there is no read-only view). Captured live
 * for technician id=1:
 *   header        "Edit Technician"
 *   submit  #add-update-btn  "Update"
 *   name field    pre-filled "john"
 *   invalid id    /admin/users/technician/999999999 → redirect /404
 */
const EXISTING_ID = 1

test.describe('Users — Edit form (Authenticated)', () => {
  test('detail GET API returns 200 for an existing user', async ({ page }) => {
    const respPromise = page.waitForResponse(
      (r) =>
        new RegExp(`/${PRIMARY_TYPE}/${EXISTING_ID}(\\?|$)`).test(r.url()) &&
        r.request().method() === 'GET',
      { timeout: 20000 }
    )
    await navigateToEdit(page, EXISTING_ID, PRIMARY_TYPE)
    const resp = await respPromise
    expect(resp.status()).toBe(200)
  })

  test('edit form pre-fills the name and shows the Update action', async ({ page }) => {
    await navigateToEdit(page, EXISTING_ID, PRIMARY_TYPE)
    await expect(page.locator('.page-header')).toContainText(/edit technician/i)
    const name = page.locator('input[placeholder="Name"]').first()
    await expect(name).toBeVisible()
    await expect(name).not.toHaveValue('')
    await expect(page.locator('#add-update-btn')).toContainText(/update/i)
  })

  // ── Negative / Resilience (Industry Standard) ─────────────────────────────

  test('an invalid id does NOT render a user — it redirects to /404', async ({ page }) => {
    await page.goto(editUrl(999999999, PRIMARY_TYPE))
    await page.waitForLoadState('domcontentloaded')
    // The failed detail GET triggers router.replace({ name: '404' }); give it time.
    await page.waitForURL('**/404', { timeout: 10000 }).catch(() => {})
    expect(new URL(page.url()).pathname).toBe('/404')
    // STRONG negative: the editable form must NOT be present for a bogus id.
    await expect(page.locator('#add-update-btn')).toHaveCount(0)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Edit fields + save → PATCH /<type> → changes persist on reload
// QA: Editing the logged-in user triggers a session refresh
// QA: Update disabled when the user lacks admin.user.update
// QA: Convert technician ⇄ requester from the edit context
