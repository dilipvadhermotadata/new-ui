import { CONFIG_TYPE } from './computer.fixture'

/**
 * Page Object Model for the Computer (Endpoint) list page
 * (/computer/<configType>).
 *
 * MCP-UNVALIDATED: live capture was unavailable when this POM was generated
 * (auth failed in the dev environment). Selectors are derived from
 * src/modules/computer/views/list.vue + list-table-row.vue and patterns proven
 * in the sister patch / remote-deployment specs. Refresh once a live MCP run
 * succeeds.
 */
export class ComputerListPage {
  constructor(page) {
    this.page = page

    // ── Core UI (derived from list.vue + FlotoPageHeader pattern) ────────────
    // FlotoPageHeader title resolves from `tc('endpoint', 2)` → "Endpoints"
    // (list.vue:28). Rendered inside `.page-header`.
    this.pageHeader = page.locator('.page-header').first()

    // FlotoSearchBar — standard placeholder pattern (list.vue:133).
    this.searchInput = page
      .locator('input[placeholder="Select field to search..."]')
      .first()

    // FlotoSearchSelector (saved-searches) in the title-append slot (list.vue:30).
    this.searchSelector = page.locator('.floto-search-selector').first()

    this.table = page.locator('table').first()

    // Refresh toolbar button (list.vue:117 — `<MIcon id="refresh-btn">`).
    this.refreshBtn = page.locator('#refresh-btn')

    // Export controls only render when items.length > 0 (list.vue:51, 78).
    this.exportIcon = page.locator('.mi-file-export, [class*="file-export"]').first()
    this.downloadIcon = page.locator('.mi-download, [class*="download"]').first()

    // FlotoCrudContainer empty state.
    this.noDataHeading = page
      .locator('h2, h3, h4')
      .filter({ hasText: /No Data Found/i })
      .first()

    // Row NAME link — the real path to detail (list-table-row.vue:31-34). The
    // full-row click targets a broken agent.view route, so always use this.
    this.firstRowNameLink = page
      .locator(`a[href*="/computer/${CONFIG_TYPE}/"]`)
      .first()

    // Selectable row checkbox — BulkActions surfaces on selection (list.vue:149).
    this.firstRowCheckbox = page
      .locator('table tbody tr input[type="checkbox"]')
      .first()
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

  async clickRefresh() {
    await this.refreshBtn.click()
    await this.page.waitForTimeout(1000)
  }

  async clickFirstRowName() {
    await this.firstRowNameLink.click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  async selectFirstRow() {
    await this.firstRowCheckbox.click()
    await this.page.waitForTimeout(500)
  }
}
