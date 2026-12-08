// MCP-UNVALIDATED: selectors derived from source code (list.vue, report-form.vue).
// Validate against live app if MCP browser becomes available.
export class ReportsListPage {
  constructor(page) {
    this.page = page

    // ── Core UI ───────────────────────────────────────────────────────────
    // Header: FlotoPageHeader with title tc('report', 2) → "Reports"
    this.pageHeader = page.locator('.floto-page-header, [class*="page-header"]').first()

    // Search: FlotoSearchBar (allow-keywords=false) → param-selector.vue renders
    // an MInput with id="main-content" and class="search-param-selector".
    this.searchInput = page
      .locator('input.search-param-selector, .search-param-selector input, input#main-content')
      .first()

    // Applied filter chips rendered by value-selector.vue
    this.filterChips = page.locator('.tag-content')

    // Create button: FlotoLink#create-btn in list.vue toolbar
    this.createLink = page.locator('#create-btn').first()

    // View History link in the header
    this.viewHistoryLink = page.locator('a[href*="report-history"]').first()

    // Table from FlotoCrudContainer as-table
    this.table = page.locator('table, .resizable-table-scroll-container').first()

    // Module sidebar (left column with sortable list items)
    this.moduleSidebar = page.locator('.hierarchy-explorer').first()

    // Report setting button
    this.settingBtn = page.locator('[class*="report-setting"]').first()
  }

  async getRowCount() {
    await this.page.waitForTimeout(1000)
    return this.table
      .locator('tbody tr')
      .count()
      .catch(() => 0)
  }

  async clickRow(index = 0) {
    const rows = this.table.locator('tbody tr')
    await rows.nth(index).locator('td').first().click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  async clickReportName(index = 0) {
    // Report names are links in the name column
    const nameLinks = this.table.locator('tbody tr td a').nth(index)
    await nameLinks.click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  /**
   * Adds a search filter by its visible field label (Name / Type / Company) and
   * returns the opened value popover, or null when the field is not offered.
   */
  async addFilterField(label) {
    await this.searchInput.click()
    await this.page.waitForTimeout(400)
    await this.searchInput.fill(label)
    await this.page.waitForTimeout(900)

    const option = this.page
      .locator('a[id^="dropdown-"]')
      .filter({ hasText: new RegExp(label, 'i') })
      .first()
    if ((await option.count()) === 0) return null
    await option.click()

    const popover = this.page.locator('.picker-overlay:not(.ant-popover-hidden)').first()
    const opened = await popover.isVisible({ timeout: 10000 }).catch(() => false)
    return opened ? popover : null
  }

  async clickModule(moduleName) {
    const moduleItem = this.moduleSidebar.locator(`text=${moduleName}`).first()
    await moduleItem.click()
    await this.page.waitForTimeout(1000)
  }
}
