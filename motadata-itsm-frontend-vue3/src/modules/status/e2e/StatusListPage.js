/**
 * Page Object Model — Status list page (module tabs + sortable status list).
 *
 * Single type-scoped route with inline popover add (StatusForm) and per-item
 * inline edit (StatusItem). Selectors are source-derived, validated by the run.
 */
export class StatusListPage {
  constructor(page) {
    this.page = page

    // FlotoModuleTabs (Request/Problem/Change/Asset/CMDB/Release/Task).
    this.moduleTabs = page.locator('.ant-tabs-nav, [class*="module-tab"]').first()
    // "Add Status" popover trigger (<a role="button">).
    this.addTrigger = page.getByRole('button', { name: /add status/i }).first()
    // Each StatusItem renders its name in a `.item-title` element.
    this.statusItems = page.locator('.item-title')
  }

  /** The status list + tabs render after the page-load search resolves. */
  async waitForList() {
    await this.moduleTabs.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    await this.page.waitForTimeout(1000)
  }

  async getItemCount() {
    await this.page.waitForTimeout(1000)
    return await this.statusItems.count().catch(() => 0)
  }
}
