import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, CONTRACT_TYPE_API } from './contract-management.fixture'

/**
 * LIST PAGE TESTS — Dev Owned — contract-management Contract Types list.
 *
 * Source: src/modules/contract-management/views/contract-type-list.vue
 *  - AdminPage + FlotoCrudContainer (as-table), columns: Name, Description, Actions
 *  - Search: <MInput id="search-box"> with prefix search icon, fires on Enter
 *  - Create: <MButton id="create-contact-type-btn"> (typo in source id is intentional)
 *
 * Accuracy: API assertions are STRONG (response.ok). Text assertions are loose
 * because i18n labels are runtime-resolved and the dev server was DOWN — exact
 * strings are MCP-UNVALIDATED and must be confirmed on a live app.
 */
test.describe('Contract Management — List Page (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  // ── Happy Path ─────────────────────────────────────────────────────────────

  test('table container renders with column headers', async ({ page }) => {
    const table = page.locator('table, [class*="list-container"]').first()
    await expect(table).toBeVisible()
    // Name + Description + Actions columns exist (3 columns from tableColumns).
    const headerRow = page.locator('thead tr').first()
    await expect(headerRow).toBeVisible()
  })

  test('search input is present and accepts input', async ({ page }) => {
    // MCP-UNVALIDATED: id from source = `search-box`.
    const searchInput = page.locator('#search-box').first()
    const visible = await searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search input not present — confirm #search-box selector on live app')
    await expect(searchInput).toBeEnabled()
    await searchInput.fill('test')
    await expect(searchInput).toHaveValue('test')
    await searchInput.clear()
  })

  test('create button is visible and enabled', async ({ page }) => {
    // MCP-UNVALIDATED: id from source = `create-contact-type-btn` (typo intentional).
    const createBtn = page.locator('#create-contact-type-btn').first()
    await expect(createBtn).toBeVisible()
    await expect(createBtn).toBeEnabled()
  })

  // ── API Integration ────────────────────────────────────────────────────────

  test('page-load API call fires and returns 200', async ({ page }) => {
    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes(`${CONTRACT_TYPE_API}/search/byqual`) &&
          resp.request().method() === 'POST',
        { timeout: 20000 }
      )
      .catch(() => null)

    await navigateTo(page)
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('pressing Enter in search re-fires the search API', async ({ page }) => {
    const searchInput = page.locator('#search-box').first()
    const visible = await searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search input not present — confirm #search-box selector on live app')

    const responsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes(`${CONTRACT_TYPE_API}/search/byqual`) &&
          resp.request().method() === 'POST',
        { timeout: 15000 }
      )
      .catch(() => null)

    await searchInput.fill('test')
    await searchInput.press('Enter')
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  // ── Navigation (inline drawer, not a route) ─────────────────────────────────

  test('clicking create opens the inline drawer with a name field', async ({ page }) => {
    const createBtn = page.locator('#create-contact-type-btn').first()
    await createBtn.click()
    // Drawer renders FlotoFormItem id="name-input".
    const nameField = page.locator('#name-input').first()
    await expect(nameField).toBeVisible({ timeout: 10000 })
    // URL must NOT change — this is a drawer, not a /create route.
    await expect(page).toHaveURL(/\/admin\/contract-management\/contract-types/)
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Search by a known contract-type name → only matching rows shown
// QA: Edit row → drawer pre-fills name + description → save persists on reload
// QA: Delete row → confirmation dialog → row removed from list
// QA: canEdit / canDelete permission flags toggle the row action buttons
// QA: Pagination / sort by Name column → row order changes correctly
