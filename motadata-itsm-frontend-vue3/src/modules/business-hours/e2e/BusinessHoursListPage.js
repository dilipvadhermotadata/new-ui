import { BASE_URL } from './business-hours.fixture'

/**
 * Page Object Model — Business Hours list page (FlotoCrudContainer as-table).
 *
 * The list has NO search box. The create link is gated by the
 * `customBusinessHour` license (canCreate), so its tests use test.skip when
 * the button is absent.
 */
export class BusinessHoursListPage {
  constructor(page) {
    this.page = page

    this.table = page.locator('table, [class*="list-container"]').first()
    // Create control: FlotoLink `as-button` renders an MButton (role=button, no
    // href — navigation is programmatic), labelled "Add Business Hours".
    this.createLink = page.getByRole('button', { name: /business hours/i }).first()
    // Row "name" cells link to the edit/detail surface.
    this.rowLinks = page.locator(`td.resource-link a[href*="${BASE_URL}/"]`)
  }

  /** The add-controls slot renders after the first fetch resolves. */
  async waitForControls() {
    await this.table.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    await this.page.waitForTimeout(1000)
  }

  async getRowCount() {
    await this.page.waitForTimeout(1000)
    return await this.table.locator('tbody tr').count().catch(() => 0)
  }

  async clickFirstRow() {
    await this.rowLinks.first().click()
    await this.page.waitForLoadState('domcontentloaded')
  }
}
