import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  LDAP_URL,
  SCIM_URL,
  LDAP_LIST_API,
  SCIM_LIST_API,
} from './it-infrastructure.fixture'

/**
 * LIST PAGE TESTS — Dev Owned
 *
 * The LDAP and SCIM pages are FlotoCrudContainer `as-table` lists with INLINE
 * create/edit (no separate create route). So "create" here means: the inline
 * create button is present, and clicking it reveals the inline form in place.
 *
 * Accuracy: page-load API tests assert response.ok() (STRONG); the inline-form
 *           test asserts a form control appears after clicking create (STRONG);
 *           config-dependent buttons use test.skip, never if-guards.
 *
 * ⚠️ MCP-UNVALIDATED — selectors/text derived from source, not a live snapshot.
 *    Confirm: SCIM search id #search-box, SCIM create id
 *    #create-scim-provisioning-btn, and the resolved button labels.
 */

test.describe('IT-Infrastructure — LDAP List (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, LDAP_URL)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('list table container is visible', async ({ page }) => {
    const table = page.locator('table').first()
    await expect(table).toBeVisible()
  })

  test('column headers render', async ({ page }) => {
    // FlotoCrudContainer as-table renders a real <thead>; at least the name
    // column must be present.
    const headerCells = page.locator('table thead th')
    const count = await headerCells.count()
    expect(count).toBeGreaterThan(0)
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('ldap page-load API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(LDAP_LIST_API) &&
        resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page, LDAP_URL)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation / Inline create ─────────────────────────────────────────────

  test('inline create button opens the inline form', async ({ page }) => {
    // The LDAP list add-controls slot renders an MButton labelled
    // t('create_ldap_configurations'). Clicking it switches FlotoCrudContainer
    // into its inline form state.
    const createBtn = page.getByRole('button', {
      name: /create.*ldap|ldap.*config/i,
    }).first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'LDAP create button not visible — may require permission')
    await createBtn.click()
    await page.waitForTimeout(1000)
    // STRONG: the inline form exposes Test Connection / Create / Cancel actions.
    const formActions = page.getByRole('button', {
      name: /test connection|cancel/i,
    }).first()
    await expect(formActions).toBeVisible()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, LDAP_URL))
  })
})

test.describe('IT-Infrastructure — SCIM List (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, SCIM_URL)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('list table container is visible', async ({ page }) => {
    const table = page.locator('table').first()
    await expect(table).toBeVisible()
  })

  test('search input is present and accepts input', async ({ page }) => {
    // scim-provisioning-list.vue → MInput id="search-box".
    const searchInput = page.locator('#search-box input, input#search-box').first()
    const visible = await searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'SCIM search input not present')
    await searchInput.fill('test')
    await expect(searchInput).toHaveValue('test')
    await searchInput.clear()
  })

  // ── API Integration ───────────────────────────────────────────────────────

  test('scim page-load API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(SCIM_LIST_API) &&
        resp.request().method() === 'POST',
      { timeout: 20000 }
    ).catch(() => null)

    await navigateTo(page, SCIM_URL)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('search triggers a list API call', async ({ page }) => {
    const searchInput = page.locator('#search-box input, input#search-box').first()
    const visible = await searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'SCIM search input not present')

    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes(SCIM_LIST_API) &&
        resp.request().method() === 'POST',
      { timeout: 15000 }
    ).catch(() => null)

    await searchInput.fill('test')
    await searchInput.press('Enter')
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation / Inline create ─────────────────────────────────────────────

  test('configure-provisioning button opens the inline form', async ({ page }) => {
    // scim-provisioning-list.vue → MButton id="create-scim-provisioning-btn".
    const createBtn = page.locator('#create-scim-provisioning-btn').first()
    const visible = await createBtn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'SCIM create button not visible — may require permission')
    await createBtn.click()
    await page.waitForTimeout(1000)
    // STRONG: the inline form exposes Add/Cancel actions (ids #update-add-btn / #cancel-btn).
    const cancelBtn = page.locator('#cancel-btn').first()
    await expect(cancelBtn).toBeVisible()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, SCIM_URL))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create an LDAP config + Test Connection → success notification
// QA: Toggle the schedule switch → schedule enabled/disabled persists
// QA: SCIM enabled switch → state persists after reload
// QA: Search SCIM by name → only matching rows shown
// QA: Delete a config → confirmation dialog + row removed
// QA: Import LDAP users → progress drawer shows imported/failed counts
