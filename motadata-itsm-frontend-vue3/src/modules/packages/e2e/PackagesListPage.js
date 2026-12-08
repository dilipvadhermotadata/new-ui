/**
 * Page Object Model for the Packages list page (/admin/packages).
 *
 * Selectors are anchored on values captured by a prior live MCP
 * `browser_snapshot`. Where a selector may match multiple elements (table
 * cells, links), `.first()` is applied so locator resolution is unambiguous.
 */
export class PackagesListPage {
  constructor(page) {
    this.page = page

    // ── Core UI (verified by MCP) ────────────────────────────────────────────
    this.pageHeader = page.locator('h4.mb-0.text-neutral.font-semibold').first()
    this.searchInput = page
      .locator('input[placeholder="Select field to search..."]')
      .first()
    this.table = page.locator('table').first()
    this.createBtn = page.locator('#add-packages-btn')
    this.noDataHeading = page
      .locator('h2')
      .filter({ hasText: 'No Data Found' })
      .first()

    // ── Table column headers (exact text captured via MCP) ───────────────────
    this.colId = page.getByRole('cell', { name: 'ID' }).first()
    this.colName = page.getByRole('cell', { name: 'Name' }).first()
    this.colVersion = page.getByRole('cell', { name: 'Version' }).first()
    this.colArchitecture = page
      .getByRole('cell', { name: 'Architecture' })
      .first()
    this.colPackageType = page
      .getByRole('cell', { name: 'Package Type' })
      .first()
    this.colVendor = page.getByRole('cell', { name: 'Vendor' }).first()
    this.colOsPlatform = page.getByRole('cell', { name: 'OS Platform' }).first()
    this.colActions = page.getByRole('cell', { name: 'Actions' }).first()

    // ── Row-level controls (only appear when at least one row exists) ────────
    this.firstEditLink = page.locator('a[href^="/admin/packages/"]').first()
    this.firstDeleteBtn = page
      .locator('table tbody tr')
      .first()
      .locator('button')
      .filter({ has: page.locator('svg, img').first() })
      .last()
  }

  async getRowCount() {
    await this.page.waitForTimeout(500)
    return await this.table
      .locator('tbody tr')
      .count()
      .catch(() => 0)
  }

  async hasNoData() {
    return await this.noDataHeading.isVisible().catch(() => false)
  }

  async search(term) {
    await this.searchInput.fill(term)
    await this.searchInput.press('Enter')
    await this.page.waitForTimeout(1500)
  }

  async clickCreate() {
    await this.createBtn.click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  async clickFirstRow() {
    await this.firstEditLink.click()
    await this.page.waitForLoadState('domcontentloaded')
  }
}
