export class ProjectListPage {
  constructor(page) {
    this.page = page

    this.pageHeader  = page.locator('.floto-page-header, [class*="page-header"]').first()
    // Exact placeholder confirmed via MCP browser_snapshot
    this.searchInput = page.locator('input[placeholder="Select field or enter a keyword to search..."]').first()
    this.table       = page.locator('table, [class*="list-container"], [class*="crud-container"]').first()
    // Project list has no toolbar-level create button — creation is via global nav + button
    this.createLink  = page.locator('a[href*="/project/create"], #create-btn').first()
    // Confirmed via MCP: button with accessible name "Refresh" in toolbar
    this.refreshBtn  = page.locator('button[title="Refresh"], button[aria-label="Refresh"]').first()
    this.exportBtn   = page.locator('[class*="export"], button[title="Export"]').first()

    this.rowCheckboxes     = page.locator('table tbody tr input[type="checkbox"]')
    this.takeActionTrigger = page.locator('button:has-text("Take Action"), [class*="bulk-action"]').first()
    this.unselectBtn       = page.locator('button:has-text("Unselect"), button:has-text("Clear")').first()
  }

  async getRowCount() {
    await this.page.waitForTimeout(1000)
    return this.table.locator('tbody tr').count().catch(() => 0)
  }

  async clickRow(index = 0) {
    // Confirmed via MCP: each row contains an <a href="/project/:id"> link that navigates.
    const link = this.page.locator('a[href*="/project/"]').nth(index)
    await link.click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  async search(term) {
    await this.searchInput.fill(term)
    await this.searchInput.press('Enter')
    await this.page.waitForTimeout(1500)
  }

  async selectRow(index = 0) {
    await this.rowCheckboxes.nth(index).click()
    await this.page.waitForTimeout(300)
  }

  async getCheckedCount() {
    const total = await this.rowCheckboxes.count()
    let count = 0
    for (let i = 0; i < total; i++) {
      if (await this.rowCheckboxes.nth(i).isChecked().catch(() => false)) count++
    }
    return count
  }

  async openTakeAction() {
    await this.takeActionTrigger.click()
    await this.page.waitForTimeout(500)
  }
}
