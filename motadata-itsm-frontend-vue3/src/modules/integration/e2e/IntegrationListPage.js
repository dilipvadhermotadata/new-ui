/**
 * Page Object Model for the Integration list page (/admin/integration).
 *
 * The page is a left-positioned MTab. The default `rest_integration` tab
 * renders a FlotoCrudContainer as-table with these per-row controls:
 *   - name      → FlotoAnchorLink (click → inline edit drawer = "detail")
 *   - enabled   → MSwitch (button[role="switch"]) — the enable/disable toggle
 *   - actions   → edit pencil + FlotoDeleteBtn
 * The "Add Integration" button sits in the add-controls slot above the table.
 *
 * ⚠️ MCP-UNVALIDATED: selectors derived from source (views/list.vue,
 *    rest-integration-list.vue, api-integration-list.vue) — not a live browser
 *    snapshot. Tighten against the real DOM once the dev server is back up.
 */
export class IntegrationListPage {
  constructor(page) {
    this.page = page

    // ── Tab strip ─────────────────────────────────────────────────────────
    this.tabStrip = page.locator('.ant-tabs-nav, [class*="tabs-nav"]').first()
    this.tabs = page.getByRole('tab')

    // ── REST integration table (default tab) ──────────────────────────────
    this.table = page.locator('table').first()
    this.rows = this.table.locator('tbody tr')

    // Add button — add-controls slot: MButton "Add Integration".
    this.addBtn = page
      .locator('button:has-text("Add"), button:has-text("add")')
      .first()

    // ── Enable/disable toggle (MSwitch) ───────────────────────────────────
    // Ant switch renders as button[role="switch"] (class ant-switch).
    this.enabledSwitches = page.locator(
      'table tbody tr [role="switch"], table tbody tr button.ant-switch'
    )

    // ── Inline edit drawer (the "detail" surface) ─────────────────────────
    this.rowNameLink = this.table.locator('tbody tr a').first()
    this.editPencil = page
      .locator('table tbody tr button:has(svg), table tbody tr .small-icon-button')
      .first()
    this.drawer = page.locator('.ant-drawer, .ant-modal').first()
    this.drawerTitle = page.locator('.ant-drawer-title, .ant-modal-title').first()
    this.submitBtn = page.locator('#add-update-btn, #update-add-btn').first()
    this.cancelBtn = page.locator('#cancel-btn').first()

    // ── API integration tab search box ────────────────────────────────────
    this.searchInput = page.locator('.search-box input, input[placeholder]').first()
  }

  async getRowCount() {
    await this.page.waitForTimeout(800)
    return await this.rows.count().catch(() => 0)
  }

  /** Number of enable/disable switches rendered in the current table. */
  async getSwitchCount() {
    return await this.enabledSwitches.count().catch(() => 0)
  }

  /** Whether the switch at `index` is in the on (checked) state. */
  async isSwitchOn(index = 0) {
    const sw = this.enabledSwitches.nth(index)
    const checked = await sw.getAttribute('aria-checked').catch(() => null)
    if (checked !== null) return checked === 'true'
    const cls = (await sw.getAttribute('class').catch(() => '')) || ''
    return cls.includes('ant-switch-checked')
  }

  async toggleSwitch(index = 0) {
    await this.enabledSwitches.nth(index).click()
    await this.page.waitForTimeout(500)
  }

  /** Open the inline edit drawer for the first row (acts as the detail view). */
  async openEditDrawer() {
    await this.rowNameLink.click()
    await this.page.waitForTimeout(800)
  }
}
