/**
 * Page Object Model for the CMDB CI list page.
 *
 * The CI list (cmdb/views/list.vue) renders a left-hand CI-type hierarchy
 * (HierarchyExplorer) and, on the right, the reused Asset AssetList table.
 * Search here is a plain MInput (NOT a FlotoSearchBar) that filters the
 * CI-type tree on the left.
 *
 * ⚠️ MCP-UNVALIDATED: selectors derived from source (list.vue, AssetList,
 *    bulk-actions.vue) — not a live browser snapshot. Tighten against the real
 *    DOM once the dev server is back up.
 */
export class CmdbListPage {
  constructor(page) {
    this.page = page

    // ── Core UI ────────────────────────────────────────────────────────────
    this.pageHeader = page.locator('.floto-page-header, [class*="page-header"]').first()
    // Left-hand CI-type tree filter — MInput with placeholder tc('search').
    this.searchInput = page
      .locator('.cmdb-list-page input[placeholder*="search" i], .cmdb-list-page input')
      .first()
    // CI-type hierarchy tree on the left column.
    this.ciTypeTree = page.locator('.cmdb-ci-selection').first()
    // Reused Asset list table on the right column.
    this.table = page.locator('.resource-list-table-layout table, .right-part table, table').first()
    this.refreshBtn = page.locator('[class*="refresh"], button[title*="Refresh" i]').first()
    this.exportBtn = page.locator('[class*="export"], button[title*="Export" i]').first()

    // ── Bulk action controls (BulkActions component) ─────────────────────────
    this.rowCheckboxes = page.locator('table tbody tr input[type="checkbox"]')
    this.takeActionTrigger = page
      .locator('button:has-text("Take Action"), [class*="bulk-action"]')
      .first()
    this.unselectBtn = page
      .locator('button:has-text("Unselect"), button:has-text("Clear")')
      .first()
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

  async filterCiTypes(term) {
    await this.searchInput.fill(term)
    await this.page.waitForTimeout(800)
  }

  async selectRow(index = 0) {
    await this.rowCheckboxes.nth(index).click()
    await this.page.waitForTimeout(300)
  }
}
