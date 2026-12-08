/**
 * Page Object Model — Users list page (FlotoCrudContainer + custom ListTable).
 *
 * Type-scoped list route (technician | requester) with FlotoSearchBar, a filter
 * dropdown, bulk-action selection, export/download/import/column-selector, and
 * create + edit on dedicated routes (create.vue / edit.vue), not inline.
 *
 * Selectors captured live via Playwright MCP against localhost:3001.
 */
export class UsersListPage {
  constructor(page) {
    this.page = page

    this.table = page.locator('table').first()
    // Name-cell links → /admin/users/<type>/:id
    this.nameLinks = page.locator('a[href*="/admin/users/"]')
    // "Add <Type>" entry.
    this.addButton = page.locator('#add-user-btn').first()
    // Import (→ /csv-batch/<type>), refresh, column-selector.
    this.importButton = page.locator('#import-btn').first()
    this.refreshButton = page.locator('#refresh-btn').first()
    this.columnSelector = page.getByRole('button', { name: /column selection/i }).first()
    // FlotoSearchBar input.
    this.searchBar = page
      .locator('#search-box input, input[placeholder="Select field to search..."]')
      .first()
    // Filter dropdown trigger.
    this.filterButton = page.locator('#all-btn').first()
    // Export / Download toolbar buttons (present only when rows exist).
    this.exportButton = page.getByRole('button', { name: /^export$/i }).first()
    this.downloadButton = page.getByRole('button', { name: /^download$/i }).first()
    // Row selection checkboxes (index 0 = header select-all).
    this.checkboxes = page.getByRole('checkbox')
    // Bulk-action bar text revealed on selection.
    this.bulkSelectedText = page.getByText(/records selected/i).first()
    // "Take Action" is a dropdown trigger rendered as text, not a <button> role.
    this.takeActionButton = page.getByText(/take action/i).first()
    // Pagination summary.
    this.paginationSummary = page.locator('text=/Showing\\s+\\d+/i').first()
  }

  /** The toolbar + table render after the user-management search POST resolves. */
  async waitForList() {
    await this.addButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    await this.page.waitForTimeout(1000)
  }

  async openFirstUser() {
    await this.nameLinks.first().click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  async openCreate() {
    await this.addButton.click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  /** Select the first data row (checkbox index 1 — index 0 is select-all). */
  async selectFirstRow() {
    await this.checkboxes.nth(1).check()
    await this.page.waitForTimeout(500)
  }
}
