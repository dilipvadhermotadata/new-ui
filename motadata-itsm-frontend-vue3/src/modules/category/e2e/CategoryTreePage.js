/**
 * Page Object Model — Category Tree/Explorer page (InfiniteTree).
 *
 * Single type-scoped route with inline add/edit (CategoryDrawer) and reorder
 * (SortDrawer). Selectors are source-derived and validated by the run.
 */
export class CategoryTreePage {
  constructor(page) {
    this.page = page

    // InfiniteTree wrapper (category-list.vue: class "hierarchy-explorer").
    this.tree = page.locator('.hierarchy-explorer').first()
    // Tree nodes carry role="treeitem".
    this.treeNodes = page.locator('[role="treeitem"]')
    // Search box (MInput, no id) — match by its placeholder ("Search by name").
    this.searchInput = page.locator('input[placeholder*="earch" i]').first()
    this.addButton = page.locator('#add-category-btn').first()
    this.reorderButton = page.locator('#re-order-btn').first()
    // FlotoModuleTabs (Request/Problem/Change/Release/Asset).
    this.moduleTabs = page.locator('.ant-tabs-nav, [class*="module-tab"]').first()
  }

  /** The tree + toolbar render after the page-load GET resolves. */
  async waitForTree() {
    await this.tree.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    await this.page.waitForTimeout(1000)
  }

  async search(term) {
    await this.searchInput.fill(term)
    await this.searchInput.press('Enter')
    await this.page.waitForTimeout(1000)
  }
}
