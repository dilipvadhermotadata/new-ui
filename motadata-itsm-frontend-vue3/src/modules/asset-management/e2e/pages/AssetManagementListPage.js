/**
 * Page Object for the Asset-Management config "list" pages.
 *
 * These are AdminPage + FlotoCrudContainer (as-table) pages — e.g.
 * manufacturer-catalog, product-type, credentials, barcode. They have:
 *   - an AdminPage wrapper (the admin chrome, breadcrumb header)
 *   - a search MInput with a module-specific placeholder
 *     (manufacturer: "Search by name", product-type: generic "Search")
 *   - a CRUD table (FlotoCrudContainer as-table → <table>)
 *   - inline add / edit with #update-add-btn (save) and #cancel-btn
 *
 * ⚠️ MCP-UNVALIDATED — selectors derived from source, not a live snapshot.
 *    Tighten the placeholder / header selectors once the dev server is up.
 */
export class AssetManagementListPage {
  constructor(page) {
    this.page = page

    // ── Core UI ──────────────────────────────────────────────────────────────
    // AdminPage renders the admin breadcrumb/page header; fall back to any
    // page-header-ish container.
    this.pageHeader = page
      .locator('.floto-page-header, [class*="page-header"], .breadcrumb')
      .first()

    // FlotoCrudContainer search box is an MInput; placeholders vary per page
    // ("Search by name", "Search"). Match either by role or generic search text.
    this.searchInput = page
      .locator('input[placeholder*="Search" i], input[placeholder*="search" i]')
      .first()

    // FlotoCrudContainer as-table renders a real <table>.
    this.table = page.locator('table, [class*="list-container"]').first()

    // Inline-add save / cancel controls (revealed when adding a new row).
    this.saveBtn = page.locator('#update-add-btn, #update-save-btn').first()
    this.cancelBtn = page.locator('#cancel-btn').first()
  }

  async getRowCount() {
    await this.page.waitForTimeout(1000)
    return await this.table
      .locator('tbody tr')
      .count()
      .catch(() => 0)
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
