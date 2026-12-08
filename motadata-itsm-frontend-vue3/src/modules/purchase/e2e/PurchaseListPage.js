/**
 * Page Object Model for the Purchase list page.
 *
 * Source: views/list.vue — FlotoCrudContainer `as-table` + ListTable, header
 * title `tc('purchase', 2)` ("Purchase Orders"), FlotoSearchSelector +
 * FlotoSearchBar (real backend search), ExportDrawer, refresh, ColumnSelector.
 *
 * ⚠️ MCP-UNVALIDATED: selectors derived from source — not a live browser
 *    snapshot. Tighten against the real DOM once the dev server is back up
 *    (search placeholders, export/refresh aria-labels, row-link shape).
 */
export class PurchaseListPage {
  constructor(page) {
    this.page = page

    // ── Core UI ────────────────────────────────────────────────────────────
    this.pageHeader = page.locator('.floto-page-header, [class*="page-header"]').first()
    // FlotoSearchSelector (header) + FlotoSearchBar — broad placeholder match.
    this.searchInput = page
      .locator('input[placeholder*="search" i], input[placeholder*="keyword" i]')
      .first()
    this.table = page.locator('.resource-list-table-layout table, table').first()
    // Toolbar buttons carry aria-label from t('refresh') / t('export').
    this.refreshBtn = page
      .locator('button[aria-label="Refresh" i], [class*="refresh"], button[title*="Refresh" i]')
      .first()
    this.exportBtn = page
      .locator('button[aria-label="Export" i], [class*="export"], button[title*="Export" i]')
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
}
