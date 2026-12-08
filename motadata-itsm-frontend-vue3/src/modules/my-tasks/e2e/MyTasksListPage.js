/**
 * Page Object Model — My-Tasks list page (/my-tasks).
 *
 * Encapsulates the locators used across my-tasks-list / my-tasks-create
 * specs so the specs stay readable.
 */
export class MyTasksListPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page
    // Header / toolbar
    this.pageHeader = page.locator('[class*="page-header"]').first()
    this.createBtn = page.locator('#create-task-btn')
    this.refreshBtn = page.locator('#refresh-btn')
    // List body
    this.crudContainer = page.locator('.resource-list-table-layout').first()
    this.table = page.locator('table.item-list-table').first()
    this.tableRows = page.locator('table.item-list-table tbody tr')
    // Search
    this.searchBar = page.locator('.floto-search-bar, [class*="search-bar"]').first()
    // No data
    this.noData = page.locator('.floto-no-data').first()
  }

  async goto() {
    await this.page.goto('/my-tasks', { timeout: 45000 })
    await this.page.waitForLoadState('domcontentloaded')
    // Wait for the my-tasks page-header OR table OR no-data placeholder.
    await Promise.race([
      this.pageHeader.waitFor({ state: 'visible', timeout: 20000 }),
      this.table.waitFor({ state: 'visible', timeout: 20000 }),
      this.noData.waitFor({ state: 'visible', timeout: 20000 }),
    ]).catch(() => {})
    await this.page.waitForTimeout(500)
  }

  async clickCreate() {
    await this.createBtn.click()
  }

  async clickRefresh() {
    await this.refreshBtn.click()
  }
}

/**
 * Page Object Model — My-Tasks create page (/my-tasks/create).
 */
export class MyTasksCreatePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page
    this.header = page.locator('[class*="page-header"]').first()
    this.submitBtn = page.locator('#create-btn')
    this.cancelBtn = page.locator('#cancel-btn')
    this.formContainer = page.locator('.ticket-form-container, form').first()
  }

  async goto() {
    await this.page.goto('/my-tasks/create', { timeout: 45000 })
    await this.page.waitForLoadState('domcontentloaded')
    // Wait for the create form scaffold (submit OR cancel button).
    await Promise.race([
      this.submitBtn.waitFor({ state: 'visible', timeout: 20000 }),
      this.cancelBtn.waitFor({ state: 'visible', timeout: 20000 }),
    ]).catch(() => {})
    await this.page.waitForTimeout(500)
  }
}

/**
 * Page Object Model — My-Tasks detail page (/my-tasks/:id).
 */
export class MyTasksDetailPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page, id) {
    this.page = page
    this.id = id
    this.backBtn = page.locator('.floto-back-button, [class*="back-button"]').first()
    this.statusBtn = page
      .getByRole('button', {
        name: /^(Open|In Progress|Pending|Resolved|Closed|New|Assigned|Submitted|Approved|Rejected|Cancelled|Implementation|Review|Planning|InProgress)$/i,
      })
      .first()
    this.reopenBtn = page.locator('#reopen-btn')
    this.tabs = page.locator('.ticket-detail-tabs .ant-tabs-tab')
  }

  async goto() {
    await this.page.goto(`/my-tasks/${this.id}`, { timeout: 45000 })
    await this.page.waitForLoadState('domcontentloaded')
    await this.page.waitForTimeout(2500)
  }
}
