import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, discoverIdFromList } from './service-catalog.fixture'

/**
 * EDIT FORM TESTS — Dev Owned (service-catalog)
 *
 * `edit` is the record surface (there is no read-only detail). Captured:
 * header shows the service name, Name pre-filled, Update/Cancel buttons,
 * 12 MTab tabs (Service Catalog Form / Workflow / SLA / Approval Workflow / …),
 * GET /service_catalog/<id>.
 * Read-only: never submits — no service is updated.
 */
test.describe('Service Catalog — Edit Form (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  let recordId = null

  test('discover a service id from the list', async ({ page }) => {
    recordId = await discoverIdFromList(page)
    expect(recordId, 'list had no service card to discover an id').toMatch(/^\d+$/)
  })

  test('edit page loads at correct URL', async ({ page }) => {
    test.skip(!recordId, 'No services in catalog')
    await navigateTo(page, recordId)
    await expect(page).toHaveURL(new RegExp(`/service-catalog/${recordId}`))
  })

  test('Name field is pre-filled with the record value', async ({ page }) => {
    test.skip(!recordId, 'No services in catalog')
    await navigateTo(page, recordId)
    const nameInput = page.getByPlaceholder(/Service Name/i).first()
    await expect(nameInput).toBeVisible()
    // STRONG: an existing record loads a non-empty Name into the form.
    await expect(nameInput).not.toHaveValue('')
  })

  test('tab navigation renders the configuration tabs', async ({ page }) => {
    test.skip(!recordId, 'No services in catalog')
    await navigateTo(page, recordId)
    await expect(page.getByRole('tablist').first()).toBeVisible()
    // MCP-captured tabs include Workflow / SLA / Tasks.
    await expect(page.getByRole('tab', { name: 'Workflow', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'SLA' }).first()).toBeVisible()
  })

  test('Update and Cancel buttons render', async ({ page }) => {
    test.skip(!recordId, 'No services in catalog')
    await navigateTo(page, recordId)
    await expect(page.getByRole('button', { name: 'Update', exact: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cancel', exact: true }).first()).toBeVisible()
  })

  test('detail GET API fires and returns 200', async ({ page }) => {
    test.skip(!recordId, 'No services in catalog')
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes('/service_catalog/') &&
        resp.url().includes(recordId) &&
        resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)
    await navigateTo(page, recordId)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!recordId, 'No services in catalog')
    await assertNoJsErrors(page, () => navigateTo(page, recordId))
  })

  // ── Negative / Resilience ─────────────────────────────────────────────────
  test('an invalid service id does not render a populated record form', async ({ page }) => {
    await page.goto('/service-catalog/999999999', { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.waitForTimeout(6000)
    const url = page.url()
    if (!/\/999999999/.test(url)) {
      expect(url).not.toContain('/999999999')
      return
    }
    // Stayed on URL — the Name field must NOT be populated with a real record's value.
    const nameInput = page.getByPlaceholder(/Service Name/i).first()
    const present = await nameInput.isVisible({ timeout: 2000 }).catch(() => false)
    if (!present) {
      // No editable form rendered for the bad id — acceptable.
      expect(present).toBeFalsy()
      return
    }
    const value = await nameInput.inputValue().catch(() => '')
    expect(value, `Bad-id edit form rendered a populated record (Name="${value}")`).toBe('')
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Edit name/fields + Update → persists on reload
// QA: Each of the 12 config tabs (Workflow, SLA, Approval, Tasks, …) saves correctly
// QA: Technicians / Email Notifications / Custom Rules tab behaviour
