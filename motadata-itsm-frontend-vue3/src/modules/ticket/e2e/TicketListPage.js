/**
 * Page Object Model for the Technician Ticket List page (co-located, Dev-owned).
 * Routes: /t/request, /t/problem, /t/change, /t/release
 *
 * Selectors validated via MCP browser snapshot against the live server
 * (E2E_BASE_URL) on 2026-06-03. The list is rendered by
 * list-with-preview-layout.vue and fetches data via POST /<type>/search/byqual.
 */
export class TicketListPage {
  constructor(page) {
    this.page = page
  }

  // ── Header ────────────────────────────────────────────────────────────────
  /** "Requests" / "Problems" / "Changes" / "Releases" heading */
  get pageHeader() {
    return this.page.locator('.floto-page-header, [class*="page-header"]').first()
  }

  // ── Search ─────────────────────────────────────────────────────────────────
  /** Main keyword search box. Placeholder: "Select field or enter a keyword to search..." */
  get searchInput() {
    return this.page.getByPlaceholder('Select field or enter a keyword to search').first()
  }

  /** Default saved-view filter chip, e.g. "Status Not In Closed" */
  get filterChip() {
    return this.page.locator('text=Status Not In Closed').first()
  }

  // ── Toolbar ────────────────────────────────────────────────────────────────
  get refreshBtn() {
    return this.page.getByRole('button', { name: 'Refresh' }).first()
  }

  get exportBtn() {
    return this.page.getByRole('button', { name: 'Export' }).first()
  }

  get downloadBtn() {
    return this.page.getByRole('button', { name: 'Download' }).first()
  }

  get columnSelectionBtn() {
    return this.page.getByRole('button', { name: 'Column Selection' }).first()
  }

  get moreActionsBtn() {
    return this.page.getByRole('button', { name: 'More Actions' }).first()
  }

  /**
   * Create entry point. The list toolbar has no dedicated "Create" button in
   * every configuration, so this matches the create link/button broadly.
   * Tests that use it must `test.skip(!visible, ...)` — never an if-guard.
   */
  get createLink() {
    return this.page.locator(
      'a[href*="request/create"], a[href*="problem/create"], a[href*="change/create"], a[href*="release/create"], #create-btn'
    ).first()
  }

  // ── View toggles ─────────────────────────────────────────────────────────
  get kanbanBtn() {
    return this.page.getByRole('button', { name: 'Kanban View' }).first()
  }

  get splitViewBtn() {
    return this.page.getByRole('button', { name: 'Split View' }).first()
  }

  /** Appears only while kanban view is active */
  get listViewBtn() {
    return this.page.getByRole('button', { name: 'List View' }).first()
  }

  get previewPanel() {
    return this.page.locator('.left-shadow-only').first()
  }

  // ── Table ────────────────────────────────────────────────────────────────
  get tableRows() {
    return this.page.locator('table tbody tr')
  }

  get rowCheckboxes() {
    return this.page.locator('table tbody tr').locator('input[type="checkbox"], [role="checkbox"]')
  }

  /** Bulk-action trigger that appears after a row is selected */
  get takeActionTrigger() {
    return this.page.locator('text=Take Action').first()
  }

  get unselectBtn() {
    return this.page.getByRole('button', { name: /Unselect/ }).first()
  }

  // ── Methods ──────────────────────────────────────────────────────────────
  async getRowCount() {
    await this.page.waitForTimeout(500)
    return this.tableRows.count()
  }

  async clickRow(index = 0) {
    const row = this.tableRows.nth(index)
    const link = row.locator('a[href*="/t/"]').first()
    if (await link.isVisible({ timeout: 2000 }).catch(() => false)) {
      await link.click()
    } else {
      await row.click()
    }
    await this.page.waitForLoadState('domcontentloaded')
  }

  async selectRow(index = 0) {
    const checkbox = this.tableRows.nth(index)
      .locator('input[type="checkbox"], [role="checkbox"]').first()
    await checkbox.click({ force: true })
    await this.page.waitForTimeout(300)
  }

  async refresh() {
    await this.refreshBtn.click()
    await this.page.waitForTimeout(1500)
  }

  async search(query) {
    await this.searchInput.fill(query)
    await this.searchInput.press('Enter')
    await this.page.waitForTimeout(1500)
  }

  async switchToKanban() {
    await this.kanbanBtn.click()
    await this.page.waitForTimeout(1500)
  }

  async switchToSplitView() {
    await this.splitViewBtn.click()
    await this.page.waitForTimeout(1000)
  }
}
