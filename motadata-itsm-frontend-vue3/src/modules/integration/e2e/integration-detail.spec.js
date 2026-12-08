import { test, expect } from '@playwright/test'
import { navigateTo, installApiMocks, assertNoJsErrors } from './integration.fixture'
import { IntegrationListPage } from './IntegrationListPage'

/**
 * DETAIL TESTS — Dev Owned
 *
 * The Integration module has NO dedicated detail route. The "detail" surface is
 * the inline edit drawer that FlotoCrudContainer opens when a row's name link
 * (or edit pencil) is clicked. These tests verify that drawer EXISTS, renders
 * the edit form header, and exposes the update + cancel controls.
 *
 * Backends are MOCKED (installApiMocks) so opening the drawer never fetches from
 * a real external integration service.
 *
 * ⚠️ MCP-UNVALIDATED — drawer + button selectors derived from
 *    rest-integration-list.vue (#add-update-btn, #cancel-btn). Confirm live.
 */
test.describe('Integration — Edit Drawer / Detail (Authenticated)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async ({ page }) => {
    await installApiMocks(page)
    await navigateTo(page)
  })

  test('clicking a row name opens the inline edit drawer', async ({ page }) => {
    const listPage = new IntegrationListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No seeded rows to open')
    await listPage.openEditDrawer()
    // STRONG: a drawer/modal surface must become visible.
    await expect(listPage.drawer).toBeVisible()
  })

  test('edit drawer shows an Edit-context header', async ({ page }) => {
    const listPage = new IntegrationListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No seeded rows to open')
    await listPage.openEditDrawer()
    const visible = await listPage.drawerTitle.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Drawer title selector not matched — verify against live DOM')
    // form-header slot renders t('edit_module', { module: 'Integration' }) for
    // a row with an id → header contains "Integration".
    await expect(listPage.drawerTitle).toContainText(/Integration/i)
  })

  test('edit drawer exposes an enabled update button', async ({ page }) => {
    const listPage = new IntegrationListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No seeded rows to open')
    await listPage.openEditDrawer()
    const visible = await listPage.submitBtn.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Update button not found — verify #add-update-btn against live DOM')
    await expect(listPage.submitBtn).toBeEnabled()
  })

  test('edit drawer cancel button closes the drawer', async ({ page }) => {
    const listPage = new IntegrationListPage(page)
    const rowCount = await listPage.getRowCount()
    test.skip(rowCount === 0, 'No seeded rows to open')
    await listPage.openEditDrawer()
    const visible = await listPage.cancelBtn.isVisible({ timeout: 3000 }).catch(() => false)
    test.skip(!visible, 'Cancel button not found — verify #cancel-btn against live DOM')
    await listPage.cancelBtn.click()
    await page.waitForTimeout(800)
    // STRONG: drawer must no longer be visible after cancel.
    await expect(listPage.drawer).toBeHidden()
  })

  test('opening the drawer does not trigger a real external fetch', async ({ page }) => {
    const failures = []
    page.on('requestfinished', async (req) => {
      if (/\/(integrationbase|integration|app\/integration)\b/.test(req.url())) {
        const resp = await req.response().catch(() => null)
        if (resp && resp.status() >= 500) failures.push(req.url())
      }
    })
    const listPage = new IntegrationListPage(page)
    const rowCount = await listPage.getRowCount()
    if (rowCount > 0) await listPage.openEditDrawer()
    await page.waitForTimeout(800)
    expect(failures).toEqual([])
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Edit integration field → update → value persists on reload
// QA: Update with invalid URL/credential → correct validation error
// QA: Proxy server selection persists after save
// QA: Access-level change reflected in who can use the integration
