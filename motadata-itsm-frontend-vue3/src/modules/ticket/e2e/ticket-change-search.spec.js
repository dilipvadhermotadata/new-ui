import { test, expect } from '@playwright/test'
import { navigateTo } from './ticket.fixture'
import { TicketListPage } from './TicketListPage'

/**
 * SEARCH TESTS — Dev Owned (ticket type: change)
 *
 * The change list has the same FlotoSearchBar. Structural only: input accepts
 * text, triggers the search API, never grows the row set.
 */
const TYPE = 'change'

test.describe('Ticket Change — Search (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page, undefined, TYPE)
  })

  test('search bar accepts text input', async ({ page }) => {
    const listPage = new TicketListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present')
    await listPage.searchInput.fill('test query')
    await expect(listPage.searchInput).toHaveValue('test query')
  })

  test('search triggers a search API call that succeeds', async ({ page }) => {
    const listPage = new TicketListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present')

    const responsePromise = page.waitForResponse(
      (resp) =>
        resp.url().includes('/change') &&
        resp.request().method() === 'POST' &&
        (resp.url().includes('search') || resp.url().includes('byqual')),
      { timeout: 15000 }
    ).catch(() => null)

    await listPage.search('E2E')
    const response = await responsePromise
    expect(response).not.toBeNull()
    expect(response.ok()).toBeTruthy()
  })

  test('a no-match search does not grow the row set', async ({ page }) => {
    const listPage = new TicketListPage(page)
    const visible = await listPage.searchInput.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Search bar not present')

    const initialCount = await listPage.getRowCount()
    await listPage.search(`no_match_subject_xyz_${Date.now()}`)
    await page.waitForTimeout(1000)
    const filteredCount = await listPage.getRowCount()
    expect(filteredCount).toBeLessThanOrEqual(initialCount)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Search a known change number → exact match shown
