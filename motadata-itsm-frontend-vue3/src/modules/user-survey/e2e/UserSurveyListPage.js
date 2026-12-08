/**
 * Page Object Model — User Survey list page (FlotoCrudContainer + ListTable).
 *
 * Create is an inline drawer (#create-user-survey-btn, license-gated); rows
 * navigate to the detail view. Selectors are source-derived, validated by the run.
 */
export class UserSurveyListPage {
  constructor(page) {
    this.page = page

    // FlotoPageHeader title = tc('user_survey', 2) → "User Surveys".
    this.pageHeader = page.locator('.floto-page-header, [class*="page-header"]').first()
    this.createButton = page.locator('#create-user-survey-btn').first()
    // FlotoSearchBar input on the list.
    this.searchInput = page.locator('[class*="search-bar"] input, input[placeholder*="search" i]').first()
    // ListTable rows.
    this.table = page.locator('table, [class*="list-table"]').first()
    this.rows = page.locator('table tbody tr, [class*="list-table"] [class*="row"]')
    this.refreshButton = page.getByRole('button', { name: /refresh/i }).first()
  }

  async waitForList() {
    await this.pageHeader.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    await this.page.waitForTimeout(1000)
  }

  async getRowCount() {
    await this.page.waitForTimeout(1000)
    return await this.table.locator('tbody tr').count().catch(() => 0)
  }
}
