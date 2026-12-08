import { MODULE_URL } from './access-scope.fixture'

/**
 * Page Object Model for the Custom Scope Configuration list page.
 *
 * The list is an AdminPage + FlotoCrudContainer (as-table). A left-side MTab
 * selects the module (request / problem / change / release / asset / cmdb); the
 * `asset` module adds a secondary horizontal MTab for the asset type. The
 * toolbar (#add-controls slot) holds an MInput search box, an #all-btn filter
 * dropdown (All / Enabled / Disabled) and the "Add Custom Scope" primary button.
 *
 * The name column renders a FlotoLink to the EDIT form (/edit/:id); there is no
 * row-click navigation. Per-row actions: duplicate (copy), edit (pencil), and a
 * FlotoDeleteBtn shown only when the record canDelete.
 *
 * ⚠️ MCP-UNVALIDATED: selectors derived from source (list.vue) — not a live
 *    snapshot. Tighten search placeholder + tab labels against the real DOM.
 */
export class AccessScopeListPage {
  constructor(page) {
    this.page = page

    // ── Core UI ────────────────────────────────────────────────────────────
    // List has no FlotoPageHeader; the AdminPage chrome wraps it. The module
    // tabs sit at the top-left.
    this.moduleTabs = page.locator('.ant-tabs-tab')
    // MInput search box (class search-box) inside the add-controls slot.
    this.searchInput = page.locator('.search-box input, input.search-box').first()
    this.filterBtn = page.locator('#all-btn')
    this.addBtn = page.locator('button:has-text("Add Custom Scope")').first()
    this.table = page.locator('.resource-list-table-layout table, table').first()

    // ── Row links / actions ──────────────────────────────────────────────────
    this.editLinks = page.locator(`a[href*="${MODULE_URL}/edit/"]`)
    this.enabledSwitches = page.locator('table tbody tr .ant-switch')
  }

  async getRowCount() {
    await this.page.waitForTimeout(1000)
    return await this.table
      .locator('tbody tr')
      .count()
      .catch(() => 0)
  }

  /** Click the name (edit) link in the first data row. */
  async clickFirstEditLink() {
    await this.editLinks.first().click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  async search(term) {
    await this.searchInput.fill(term)
    await this.searchInput.press('Enter')
    await this.page.waitForTimeout(1500)
  }

  /** Select a module tab by its visible label (e.g. "Asset"). */
  async selectModuleTab(label) {
    await this.moduleTabs.filter({ hasText: label }).first().click()
    await this.page.waitForTimeout(1500)
  }
}
