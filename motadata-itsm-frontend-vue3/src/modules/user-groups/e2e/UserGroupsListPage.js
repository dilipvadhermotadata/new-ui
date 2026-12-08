/**
 * Page Object Model — User Groups list page (FlotoCrudContainer as-table).
 *
 * Type-scoped list route (technician | requester) with an MInput search box,
 * Export/Download (rows>0 only), per-row History/Edit/Delete, and create + edit
 * on dedicated routes (create.vue / edit.vue), not inline.
 *
 * Selectors captured live via Playwright MCP against localhost:3001.
 */
export class UserGroupsListPage {
  constructor(page) {
    this.page = page

    // FlotoCrudContainer renders an HTML <table>.
    this.table = page.locator('table').first()
    this.rows = page.locator('table tbody tr')
    // Name-cell links → /admin/user-groups/<type>/:id
    this.nameLinks = page.locator('td.resource-link a, a[href*="/admin/user-groups/"]')
    // "Create <Type> Group" entry (FlotoLink as-button).
    this.createButton = page.locator(':is(a,button)', { hasText: /create .* group/i }).first()
    // MInput search box (placeholder "Search").
    this.searchInput = page.locator('input[placeholder="Search"]').first()
    // Export / Download toolbar buttons (present only when rows exist).
    this.exportButton = page.getByRole('button', { name: /^export$/i }).first()
    this.downloadButton = page.getByRole('button', { name: /^download$/i }).first()
    // Per-row History trigger (AdminAuditDrawer).
    this.historyButtons = page.getByRole('button', { name: /history/i })
    // Empty-state heading (requester has no seeded data).
    this.noData = page.getByText(/no data found/i).first()
    // Pagination summary ("Showing 1-8 of 8 items").
    this.paginationSummary = page.locator('text=/Showing\\s+\\d+/i').first()
  }

  /** The toolbar + table render after the search/byqual POST resolves. */
  async waitForList() {
    await this.createButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    await this.page.waitForTimeout(1000)
  }

  async openFirstGroup() {
    await this.nameLinks.first().click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  async openCreate() {
    await this.createButton.click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  async search(term) {
    await this.searchInput.fill(term)
    await this.searchInput.press('Enter')
    await this.page.waitForTimeout(1000)
  }
}
