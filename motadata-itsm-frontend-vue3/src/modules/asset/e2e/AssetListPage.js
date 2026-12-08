/**
 * Page Object Model for the Asset list page.
 *
 * ⚠️ MCP-UNVALIDATED: selectors derived from source (list.vue, bulk-actions.vue,
 *    export-drawer.vue) — not a live browser snapshot. Tighten against the real
 *    DOM once the dev server is back up.
 */
export class AssetListPage {
  constructor(page) {
    this.page = page

    // ── Core UI ────────────────────────────────────────────────────────────
    this.pageHeader = page.locator('.floto-page-header, [class*="page-header"]').first()
    // FlotoSearchSelector in the header — broad placeholder match.
    this.searchInput = page
      .locator('input[placeholder*="search" i], input[placeholder*="keyword" i]')
      .first()
    this.table = page.locator('.resource-list-table-layout table, table').first()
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

  async search(term) {
    await this.searchInput.fill(term)
    await this.searchInput.press('Enter')
    await this.page.waitForTimeout(1500)
  }

  async selectRow(index = 0) {
    await this.rowCheckboxes.nth(index).click()
    await this.page.waitForTimeout(300)
  }
}
