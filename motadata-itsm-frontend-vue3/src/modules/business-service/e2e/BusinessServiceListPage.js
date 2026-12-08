/**
 * Page Object Model — Business Service list page (FlotoCrudContainer as-table).
 *
 * Single-route module with inline drawer create/edit. Selectors are
 * source-derived (#search-box, etc.) and validated by the test run.
 */
export class BusinessServiceListPage {
  constructor(page) {
    this.page = page

    this.table = page.locator('table, [class*="list-container"]').first()
    // #search-box is the MInput wrapper id — target the nested <input>.
    this.searchInput = page.locator('#search-box input, input#search-box').first()
    // "Create Business Service" MButton (no id) in the add-controls slot.
    this.createButton = page.getByRole('button', { name: /create business service/i }).first()
    // Row name cells are FlotoAnchorLink (click → opens edit drawer).
    this.rowNameLinks = page.locator('td.resource-link a')
  }

  /** The toolbar renders after the first fetch resolves. */
  async waitForControls() {
    await this.table.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    await this.page.waitForTimeout(1000)
  }

  async getRowCount() {
    await this.page.waitForTimeout(1000)
    return await this.table.locator('tbody tr').count().catch(() => 0)
  }

  async search(term) {
    await this.searchInput.fill(term)
    await this.searchInput.press('Enter')
    await this.page.waitForTimeout(1500)
  }
}
