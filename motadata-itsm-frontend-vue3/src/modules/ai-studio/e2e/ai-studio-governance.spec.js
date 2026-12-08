import { test, expect } from '@playwright/test'
import { navigateToUrl, assertNoJsErrors, GOVERNANCE_URL, GOVERNANCE_API } from './ai-studio.fixture'

/**
 * AI GOVERNANCE — Dev Owned (Dashboard shape)
 *
 * A tabbed page (Analytics / General / Vector Store). The Analytics tab shows
 * credit-usage metric tiles and Highcharts. Dev verifies the route loads, the
 * translated header + tabs render, metric tiles + at least one chart paint, and
 * the governance config API returns 2xx. Datapoint correctness is QA.
 *
 * Metric tiles captured via MCP:
 *   Total Credits Consumption, Total Credits Remaining, Avg Credit Per Session,
 *   Total Active Agents, Total Active Teams, Total Session Created
 */
const METRICS = [
  'Total Credits Consumption',
  'Total Credits Remaining',
  'Total Active Agents',
  'Total Active Teams',
]

test.describe('AI Studio — Governance Dashboard (Authenticated)', () => {

  test('page loads at correct URL with translated header', async ({ page }) => {
    await navigateToUrl(page, GOVERNANCE_URL)
    await expect(page).toHaveURL(/\/admin\/governance/)
    await expect(page.getByRole('heading', { name: 'Governance' }).first()).toBeVisible()
  })

  test('Analytics, General and Vector Store tabs are present', async ({ page }) => {
    await navigateToUrl(page, GOVERNANCE_URL)
    await expect(page.getByRole('tab', { name: 'Analytics' }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'General' }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Vector Store' }).first()).toBeVisible()
  })

  test('analytics metric tiles render with their labels', async ({ page }) => {
    await navigateToUrl(page, GOVERNANCE_URL)
    await page.waitForTimeout(3000) // dashboards do heavy paint
    for (const metric of METRICS) {
      await expect(
        page.getByRole('heading', { name: metric, exact: true }).first(),
        `Metric tile "${metric}" did not render`,
      ).toBeVisible()
    }
  })

  test('at least one analytics chart renders real content', async ({ page }) => {
    await navigateToUrl(page, GOVERNANCE_URL)
    await page.waitForTimeout(3500)
    const chart = page.locator('.highcharts-container, [class*="chart"]').first()
    await expect(chart).toBeVisible()
    // STRONG: rules out an empty/skeleton chart container
    const html = await chart.innerHTML()
    expect(html.length).toBeGreaterThan(50)
  })

  test('governance config API fires and returns 200', async ({ page }) => {
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes(GOVERNANCE_API) && resp.request().method() === 'GET',
      { timeout: 20000 }
    ).catch(() => null)
    await navigateToUrl(page, GOVERNANCE_URL)
    const response = await responsePromise
    expect(response, 'Governance config API did not fire').not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToUrl(page, GOVERNANCE_URL))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Metric tile values match the underlying credit-usage data source
// QA: Date-range filter changes update charts correctly
// QA: Vector Store tab → configuration save round-trips
// QA: General tab → governance policy changes apply to agents/teams
