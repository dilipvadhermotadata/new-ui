/**
 * Page Object Model for the Patch list page (/patch).
 *
 * MCP-UNVALIDATED: live capture was unavailable when this POM was generated
 * (auth failed in the dev environment). Selectors are derived from
 * src/modules/patch/views/list.vue and patterns proven to work in the
 * packages/my-tasks specs. Refresh once a live MCP run succeeds.
 */
export class PatchListPage {
  constructor(page) {
    this.page = page

    // ── Core UI (derived from list.vue + FlotoPageHeader pattern) ────────────
    // FlotoPageHeader renders title inside `.page-header`. Title text comes
    // from `tc(moduleName, 2)` → "Patches".
    this.pageHeader = page.locator('.page-header').first()

    // FlotoSearchBar — placeholder pattern matches what packages-i18n confirmed:
    // "Select field to search...".
    this.searchInput = page
      .locator('input[placeholder="Select field to search..."]')
      .first()

    // FlotoSearchSelector renders an additional combobox-style input next to
    // the title (FlotoPageHeader > title-append slot, list.vue:26).
    this.searchSelector = page.locator('.floto-search-selector').first()

    this.table = page.locator('table').first()

    // The create button is a FlotoLink rendered as a button (list.vue:137-147)
    // — it has no id; identify it by visible text "Create Patch".
    this.createBtn = page
      .getByRole('link', { name: /Create Patch/i })
      .first()

    // Toolbar icon buttons (list.vue:99, 119-125, 130).
    this.refreshBtn = page.locator('#refresh-btn')
    this.downloadPatchBtn = page.locator('#download-patch-btn')
    this.loadingPatchIcon = page.locator('#loading-patch-btn')

    // FlotoCrudContainer empty state — packages-list uses the same component;
    // when no data is returned a "No Data Found" heading appears.
    this.noDataHeading = page
      .locator('h2, h3, h4')
      .filter({ hasText: /No Data Found/i })
      .first()

    // Row link pattern — any anchor pointing into /patch/<id>.
    this.firstRowLink = page.locator('a[href^="/patch/"]').first()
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

  async clickRefresh() {
    await this.refreshBtn.click()
    await this.page.waitForTimeout(1000)
  }

  async clickFirstRow() {
    await this.firstRowLink.click()
    await this.page.waitForLoadState('domcontentloaded')
  }
}
