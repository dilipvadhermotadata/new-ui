/**
 * Page Object Model for the Software License list page.
 *
 * The list is a FlotoCrudContainer (as-table) rendered by views/list.vue:
 *   - Header title = tc('software_license', 2)
 *   - Add button   = #add-software-license-btn (label: add_software_license)
 *   - Search       = FlotoSearchBar in the header row
 *   - Table        = ListTable (reused from users module)
 *   - Inline drawer create/edit → submit #add-update-btn, cancel #cancel-btn
 *
 * ⚠️ MCP-UNVALIDATED: selectors derived from source (views/list.vue) — not a
 *    live browser snapshot. Tighten against the real DOM once the dev server is up.
 */
export class SoftwareLicenseListPage {
  constructor(page) {
    this.page = page

    // ── Core UI ────────────────────────────────────────────────────────────
    this.pageHeader = page.locator('.floto-page-header, [class*="page-header"]').first()
    // FlotoSearchBar input — broad placeholder match (allow-keywords=false).
    this.searchInput = page
      .locator('input[placeholder*="search" i], input[placeholder*="keyword" i], input[placeholder*="field" i]')
      .first()
    this.table = page.locator('table').first()
    this.addBtn = page.locator('#add-software-license-btn').first()
    // Refresh is a circle icon button with aria-label = t('refresh').
    this.refreshBtn = page.locator('button[aria-label*="refresh" i], button[aria-label*="Refresh"]').first()

    // ── Inline create/edit drawer controls ──────────────────────────────────
    this.drawerSubmitBtn = page.locator('#add-update-btn').first()
    this.drawerCancelBtn = page.locator('#cancel-btn').first()
    this.drawer = page.locator('.ant-drawer-open, .ant-drawer').first()
  }

  async getRowCount() {
    await this.page.waitForTimeout(1000)
    return await this.table.locator('tbody tr').count().catch(() => 0)
  }

  async clickRow(index = 0) {
    const rows = this.table.locator('tbody tr')
    await rows.nth(index).click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  async search(term) {
    await this.searchInput.fill(term)
    await this.searchInput.press('Enter')
    await this.page.waitForTimeout(1500)
  }
}
