import { test, expect } from '@playwright/test'
import {
  navigateTo,
  navigateAndWaitForSearch,
  waitForListLoad,
  GL_CODE_URL,
  COST_CENTER_URL,
  ADDRESS_URL,
  GL_CODE_API,
  COST_CENTER_API,
  ADDRESS_API,
} from './purchase-management.fixture'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * Each of the three config lists (gl-code / cost-center / address) is a
 * FlotoCrudContainer `as-table` with an inline create/edit form. The Dev surface:
 *   - the search box + create button render (structural shell)
 *   - the page-load search API fires and returns 200 (API integration)
 *   - the inline create form opens with its submit/cancel buttons, and Cancel
 *     closes it (navigation within the inline CRUD flow)
 *
 * Accuracy notes:
 *   - We assert on stable ids (#search-box, #create-*, #create-update-btn,
 *     #cancel-btn) derived from the views — NOT on i18n labels (dev server was
 *     down, so resolved English text could not be captured).
 *   - Row-count assertions are AVOIDED: a fresh tenant may have zero config
 *     rows, so toBeGreaterThan(0) would be a false negative. Data presence is a
 *     QA concern — Dev asserts the API responded 200.
 *
 * ⚠️ MCP-UNVALIDATED — selectors code-derived from the *-list.vue views.
 */

// ── GL Code list ──────────────────────────────────────────────────────────────
test.describe('Purchase-Management — GL Code List (Authenticated)', () => {

  test('search box renders', async ({ page }) => {
    await navigateTo(page, GL_CODE_URL)
    await waitForListLoad(page)
    await expect(page.locator('#search-box').first()).toBeVisible()
  })

  test('create GL Code button renders and is enabled', async ({ page }) => {
    await navigateTo(page, GL_CODE_URL)
    await waitForListLoad(page)
    const createBtn = page.locator('#create-gl-code').first()
    await expect(createBtn).toBeVisible()
    await expect(createBtn).toBeEnabled()
  })

  test('page-load search API returns 200', async ({ page }) => {
    const response = await navigateAndWaitForSearch(page, GL_CODE_URL, GL_CODE_API)
    // STRONG: the byqual POST must fire AND succeed. A missing/failed call here
    // means the list never loaded its data — the core of an API-integration test.
    expect(response, 'gl-code search/byqual POST did not fire').not.toBeNull()
    expect(response.status()).toBe(200)
  })

  test('inline create form opens with submit + cancel, and Cancel closes it', async ({ page }) => {
    await navigateTo(page, GL_CODE_URL)
    await waitForListLoad(page)
    await page.locator('#create-gl-code').first().click()
    // The inline form exposes the gl-code input + submit/cancel controls.
    const glCodeInput = page.locator('#gl-code-input').first()
    const submit = page.locator('#create-update-btn').first()
    const cancel = page.locator('#cancel-btn').first()
    await expect(glCodeInput).toBeVisible()
    await expect(submit).toBeVisible()
    await expect(cancel).toBeVisible()
    // Cancel must dismiss the inline form.
    await cancel.click()
    await page.waitForTimeout(500)
    await expect(glCodeInput).toBeHidden()
  })
})

// ── Cost Center list ──────────────────────────────────────────────────────────
test.describe('Purchase-Management — Cost Center List (Authenticated)', () => {

  test('search box renders', async ({ page }) => {
    await navigateTo(page, COST_CENTER_URL)
    await waitForListLoad(page)
    await expect(page.locator('#search-box').first()).toBeVisible()
  })

  test('create Cost Center button renders and is enabled', async ({ page }) => {
    await navigateTo(page, COST_CENTER_URL)
    await waitForListLoad(page)
    const createBtn = page.locator('#create-cost-center').first()
    await expect(createBtn).toBeVisible()
    await expect(createBtn).toBeEnabled()
  })

  test('page-load search API returns 200', async ({ page }) => {
    const response = await navigateAndWaitForSearch(page, COST_CENTER_URL, COST_CENTER_API)
    expect(response, 'cost-center search/byqual POST did not fire').not.toBeNull()
    expect(response.status()).toBe(200)
  })

  test('inline create form opens with name + submit + cancel, and Cancel closes it', async ({ page }) => {
    await navigateTo(page, COST_CENTER_URL)
    await waitForListLoad(page)
    await page.locator('#create-cost-center').first().click()
    const nameInput = page.locator('#name-input').first()
    const submit = page.locator('#create-update-btn').first()
    const cancel = page.locator('#cancel-btn').first()
    await expect(nameInput).toBeVisible()
    await expect(submit).toBeVisible()
    await expect(cancel).toBeVisible()
    await cancel.click()
    await page.waitForTimeout(500)
    await expect(nameInput).toBeHidden()
  })
})

// ── Address list ──────────────────────────────────────────────────────────────
// NOTE: address-list.vue reuses the id #create-cost-center for its "Add Address"
// button (copy/paste from cost-center). Code-derived; flagged for QA cleanup.
test.describe('Purchase-Management — Address List (Authenticated)', () => {

  test('search box renders', async ({ page }) => {
    await navigateTo(page, ADDRESS_URL)
    await waitForListLoad(page)
    await expect(page.locator('#search-box').first()).toBeVisible()
  })

  test('add Address button renders and is enabled', async ({ page }) => {
    await navigateTo(page, ADDRESS_URL)
    await waitForListLoad(page)
    const createBtn = page.locator('#create-cost-center').first()
    await expect(createBtn).toBeVisible()
    await expect(createBtn).toBeEnabled()
  })

  test('page-load search API returns 200', async ({ page }) => {
    const response = await navigateAndWaitForSearch(page, ADDRESS_URL, ADDRESS_API)
    expect(response, 'address search/byqual POST did not fire').not.toBeNull()
    expect(response.status()).toBe(200)
  })

  test('inline create form opens with name + street + submit + cancel, and Cancel closes it', async ({ page }) => {
    await navigateTo(page, ADDRESS_URL)
    await waitForListLoad(page)
    await page.locator('#create-cost-center').first().click()
    const nameInput = page.locator('#name-input').first()
    const streetInput = page.locator('#street-input').first()
    const cancel = page.locator('#cancel-btn').first()
    await expect(nameInput).toBeVisible()
    await expect(streetInput).toBeVisible()
    await expect(page.locator('#create-update-btn').first()).toBeVisible()
    await cancel.click()
    await page.waitForTimeout(500)
    await expect(nameInput).toBeHidden()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create GL Code / Cost Center / Address end-to-end → row appears in list
// QA: Edit a row via the pencil/link → changes persist after refresh
// QA: Delete a row → confirmation dialog + row removed from list
// QA: Required-field validation messages on each inline form (glCode, name,
//     cost center code, owner, department, street, city, state, country)
// QA: Cost Center owner/department/company pickers populate from their stores
// QA: Search filters the list by glCode / name (byqual `contains` qualification)
// QA: canEdit / canDelete permission flags hide edit + delete controls per row
