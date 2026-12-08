import { CONFIG_TYPE } from './remote-deployment.fixture'

/**
 * Page Object Model for the Remote Deployment list page.
 *
 * URL pattern: /remote-deployment/<configType>
 *
 * MCP-UNVALIDATED: live capture was unavailable when this POM was generated
 * (auth failed in the dev environment). Selectors are derived from
 * src/modules/remote-deployment/views/list.vue and patterns proven to work
 * in the sister patch / packages specs. Refresh once a live MCP run
 * succeeds.
 */
export class RemoteDeploymentListPage {
  constructor(page) {
    this.page = page

    // ── Core UI (derived from list.vue + FlotoPageHeader pattern) ────────────
    // FlotoPageHeader renders title inside `.page-header`. Title text comes
    // from `tc(moduleName, 2)` where moduleName is the configType — e.g.
    // "Remote Deployments" (plural).
    this.pageHeader = page.locator('.page-header').first()

    // FlotoSearchBar — placeholder pattern matches what the packages-i18n
    // spec confirmed against the same component: "Select field to search...".
    this.searchInput = page
      .locator('input[placeholder="Select field to search..."]')
      .first()

    // FlotoSearchSelector (saved-searches dropdown) renders in the
    // FlotoPageHeader title-append slot (list.vue:25).
    this.searchSelector = page.locator('.floto-search-selector').first()

    this.table = page.locator('table').first()

    // The Create button is a FlotoLink rendered as a button (list.vue:58-69)
    // with text computed from `t('create_module', { module: tc(moduleName) })`.
    // Match by visible text — the rendered string starts with "Create".
    this.createBtn = page
      .getByRole('link', { name: /^Create\b/i })
      .first()

    // FlotoCrudContainer empty state — same component used by packages/patch;
    // when no records are returned the "No Data Found" heading appears.
    this.noDataHeading = page
      .locator('h2, h3, h4')
      .filter({ hasText: /No Data Found/i })
      .first()

    // BulkActions trigger appears on row selection (list.vue:115-122). It
    // renders inside the FlotoCrudContainer bulk-actions slot — the exact
    // visible bulk-actions toolbar.
    this.bulkActionsBar = page.locator('.bulk-actions-bar, [class*="bulk-action"]').first()

    // Row link pattern — any anchor pointing into the canonical configType
    // detail URL.
    this.firstRowLink = page
      .locator(`a[href*="/remote-deployment/${CONFIG_TYPE}/"]`)
      .first()

    // Selectable row checkbox — FlotoCrudContainer rows expose Ant checkboxes
    // when `selectable` is set (list.vue:140 selectable + ListTable selectable).
    this.firstRowCheckbox = page
      .locator('table tbody tr input[type="checkbox"]')
      .first()
  }

  async getRowCount() {
    await this.page.waitForTimeout(500)
    return await this.table
      .locator('tbody tr')
      .count()
      .catch(() => 0)
  }

  async hasNoData() {
    return await this.noDataHeading.isVisible().catch(() => false)
  }

  async clickCreate() {
    await this.createBtn.click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  async clickFirstRow() {
    await this.firstRowLink.click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  async selectFirstRow() {
    await this.firstRowCheckbox.click()
    await this.page.waitForTimeout(500)
  }
}
