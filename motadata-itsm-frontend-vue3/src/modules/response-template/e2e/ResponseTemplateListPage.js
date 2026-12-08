import { BASE_URL } from './response-template.fixture'

/**
 * Page Object Model — Response Template list page (FlotoCrudContainer as-table).
 *
 * Create/edit are inline drawers (no working routes). Selectors are
 * source-derived and validated by the run.
 */
export class ResponseTemplateListPage {
  constructor(page) {
    this.page = page

    this.table = page.locator('table, [class*="list-container"]').first()
    // #search-box is the MInput wrapper id — target the nested <input>.
    this.searchInput = page.locator('#search-box input, input#search-box').first()
    this.createButton = page.getByRole('button', { name: /create response template/i }).first()
    // Row name cells are FlotoAnchorLink (click → opens inline edit drawer).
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
