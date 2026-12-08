/**
 * Page Object Model — Templates list page (FlotoCrudContainer as-table).
 *
 * Single type-scoped list route with module-tab switching (Request/Problem/
 * Change/Release) and per-row create/edit/duplicate/delete/enable-toggle.
 * Create + edit happen on dedicated routes (create.vue / edit.vue), not inline.
 *
 * Selectors captured live via Playwright MCP against localhost:3001.
 */
export class TemplatesListPage {
  constructor(page) {
    this.page = page

    // FlotoCrudContainer renders an HTML <table>.
    this.table = page.locator('table').first()
    // Data rows carry the resource-link name cell.
    this.rows = page.locator('table tbody tr')
    // Name-cell links → /admin/templates/:id?type=...
    this.nameLinks = page.locator('td.resource-link a, a[href*="/admin/templates/"]')
    // "Create Template" entry (FlotoLink as-button).
    this.createButton = page.locator(':is(a,button)', { hasText: /create template/i }).first()
    // FlotoModuleTabs (Request/Problem/Change/Release).
    this.moduleTabs = page.locator('.ant-tabs-tab')
    // Per-row enable/disable switch.
    this.enableSwitches = page.locator('.ant-switch')
    // Pagination summary ("Showing 1-6 of 6 items").
    this.paginationSummary = page.locator('text=/Showing\\s+\\d+/i').first()
  }

  /** The toolbar + table render after the search/byqual POST resolves. */
  async waitForList() {
    await this.createButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    await this.page.waitForTimeout(1000)
  }

  /** Switch to a module tab by its visible label (e.g. "Problem"). */
  async switchModule(label) {
    await this.moduleTabs.filter({ hasText: new RegExp(`^${label}$`, 'i') }).first().click()
    await this.page.waitForTimeout(1500)
  }

  async openFirstTemplate() {
    await this.nameLinks.first().click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  async openCreate() {
    await this.createButton.click()
    await this.page.waitForLoadState('domcontentloaded')
  }
}
