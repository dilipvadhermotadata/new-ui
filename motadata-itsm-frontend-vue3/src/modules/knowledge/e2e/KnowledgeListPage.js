import { SEARCH_PLACEHOLDER, CREATE_BTN_ID } from './knowledge.fixture'

/**
 * Page Object Model for the Knowledge list page (/knowledge).
 *
 * MCP-UNVALIDATED: the dev server was not running during scaffold, so selectors
 * are derived from the component source (views/list.vue, components/kb-list.vue).
 * Confirm against a live browser before treating failures as real bugs.
 *
 * Source anchors:
 *   - Header:        FlotoPageHeader :title="t('knowledge')"  → .floto-page-header
 *   - Create button: FlotoLink id="create-btn" → #create-btn
 *   - Search:        FlotoSearchBar :search-bar-placeholder → input[placeholder="Select field to search..."]
 *   - Folder list:   FolderSelector (left column)
 *   - Table:         FlotoCrudContainer as-table inside KBList — only renders
 *                    when a folder is selected or a search is active.
 */
export class KnowledgeListPage {
  constructor(page) {
    this.page = page

    // ── Core UI ───────────────────────────────────────────────────────────────
    this.pageHeader = page.locator('.floto-page-header, [class*="page-header"]').first()
    this.searchInput = page.locator(`input[placeholder="${SEARCH_PLACEHOLDER}"]`).first()
    this.createLink = page.locator(`${CREATE_BTN_ID}, a[href*="/knowledge/create"]`).first()

    // KBList renders a FlotoCrudContainer as-table → a real <table>.
    this.table = page.locator('table').first()

    // Left-hand folder selector (always present on the list page).
    this.folderSelector = page
      .locator('[class*="folder-selector"], [class*="master-in-box"]')
      .first()
    // Individual folder rows inside the selector (best-effort selector).
    this.folderItems = page.locator('[class*="folder-item"]')
  }

  async getRowCount() {
    await this.page.waitForTimeout(1000)
    return await this.table.locator('tbody tr').count().catch(() => 0)
  }

  async clickRow(index = 0) {
    const rows = this.table.locator('tbody tr')
    await rows.nth(index).click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  /**
   * Select the first folder to force the KBList table to render
   * (default list load shows the Analytics panel instead of the table).
   * Returns true if a folder was clicked.
   */
  async selectFirstFolder() {
    const first = this.folderItems.first()
    if (await first.isVisible({ timeout: 3000 }).catch(() => false)) {
      await first.click()
      await this.page.waitForTimeout(1500)
      return true
    }
    return false
  }

  async search(term) {
    await this.searchInput.fill(term)
    await this.searchInput.press('Enter')
    await this.page.waitForTimeout(1500)
  }
}
