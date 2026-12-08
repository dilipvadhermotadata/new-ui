/**
 * Page Object Model for the Registry Template list page
 * (/admin/registry-template).
 *
 * MCP-UNVALIDATED: live capture was unavailable when this POM was generated
 * (auth failed in the dev environment). Selectors are derived from
 * src/modules/registry-template/views/list.vue and patterns proven to work in
 * the sister packages admin spec. Refresh once a live MCP run succeeds.
 */
export class RegistryTemplateListPage {
  constructor(page) {
    this.page = page

    // ── Core UI (derived from list.vue — AdminPage + FlotoCrudContainer) ─────
    // AdminPage renders the section header. There is no FlotoPageHeader on the
    // list page; the search box and add button live in the add-controls slot.
    // Search is a plain MInput with id="search-box" (list.vue:14).
    this.searchInput = page.locator('#search-box input').first()

    // Add button — FlotoLink rendered as a button with a stable id
    // (list.vue:28). Label resolves from tc('add_registry_template').
    this.addBtn = page.locator('#add-registry-template-btn')

    // FlotoCrudContainer as-table renders a real <table>.
    this.table = page.locator('table').first()

    // Row name cell links to the edit form (list.vue:40). Any anchor into the
    // edit route identifies a data row.
    this.firstRowEditLink = page
      .locator('a[href*="/admin/registry-template/edit/"]')
      .first()

    // FlotoDeleteBtn renders a delete icon button per row (list.vue:60).
    this.firstDeleteBtn = page
      .locator('table tbody tr')
      .first()
      .locator('button')
      .last()

    // FlotoCrudContainer empty state.
    this.noDataHeading = page
      .locator('h2, h3, h4, p')
      .filter({ hasText: /No Data Found/i })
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

  async clickAdd() {
    await this.addBtn.click()
    await this.page.waitForLoadState('domcontentloaded')
  }

  async clickFirstRowName() {
    await this.firstRowEditLink.click()
    await this.page.waitForLoadState('domcontentloaded')
  }
}
