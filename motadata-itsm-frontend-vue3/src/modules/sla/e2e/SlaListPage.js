import { BASE_URL } from './sla.fixture'

/**
 * Page Object Model — SLA list page (FlotoCrudContainer as-table).
 *
 * Selectors derived from source (dev server was down during scaffold):
 *   - search input  → #search-box           (views/list.vue)
 *   - create link   → #create-sla-btn        (FlotoLink → /admin/sla/create)
 *   - row links     → a[href^="/admin/sla/<moduleName>/<id>"]
 *   - "SLA Setting" → MButton with cog icon (inline settings form trigger)
 */
export class SlaListPage {
  constructor(page) {
    this.page = page

    // ── Core UI ──────────────────────────────────────────────────────────────
    // Input-precise selectors: both alternatives match an <input> element, so
    // `.first()` can never resolve to the (non-editable) MInput wrapper div —
    // whether the id="search-box" lands on the wrapper or the input itself.
    this.searchInput = page.locator('#search-box input, input#search-box').first()
    this.table = page.locator('table, [class*="list-container"]').first()
    this.createLink = page.locator('#create-sla-btn').first()
    // Row "name" cells link to the edit/detail surface.
    this.rowLinks = page.locator(`td.resource-link a[href*="${BASE_URL}/"]`)
  }

  /**
   * The list toolbar (search box + create button) lives in FlotoCrudContainer's
   * `add-controls` slot, which renders only after the first fetch resolves. Wait
   * for the always-present search input before asserting on toolbar elements so
   * slow fetches don't cause false skips/timeouts.
   */
  async waitForControls() {
    await this.searchInput.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
  }

  async getRowCount() {
    await this.page.waitForTimeout(1000)
    return await this.table.locator('tbody tr').count().catch(() => 0)
  }

  async clickFirstRow() {
    await this.rowLinks.first().click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  async search(term) {
    await this.searchInput.fill(term)
    await this.searchInput.press('Enter')
    await this.page.waitForTimeout(1500)
  }
}
