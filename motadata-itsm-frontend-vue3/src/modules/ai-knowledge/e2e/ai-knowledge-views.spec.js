import { test, expect } from '@playwright/test'
import { navigateTo } from './ai-knowledge.fixture'

/**
 * VIEW TOGGLE TESTS — Dev Owned
 *
 * The folder list supports a grid ⇄ list view toggle (`toggleViewMode`). The
 * toggle is the single icon-only square button in the toolbar
 * (`button.ant-btn-square`): in grid mode it shows the `fa-listView` icon and
 * renders `.knowledge-card` cards; in list mode it shows the `fa-card-view`
 * icon and renders table rows. All values are MCP-captured.
 *
 * These assert the layout actually switches — not just that a button exists.
 */
const CARD = '.knowledge-card'
const TOGGLE = 'button.ant-btn-square'
const TABLE_ROWS = 'table tbody tr'

test.describe('AI Knowledge — View Toggle (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
    await page.waitForTimeout(2000)
  })

  test('grid view is the default and renders folder cards', async ({ page }) => {
    const cards = await page.locator(CARD).count()
    // STRONG: seed env has folders, default view is the card grid
    expect(cards).toBeGreaterThan(0)
    // The toggle offers the "switch to list" affordance
    await expect(page.locator(`${TOGGLE} .fa-listView`).first()).toBeVisible()
  })

  test('toggling switches from card grid to table rows', async ({ page }) => {
    const cardsBefore = await page.locator(CARD).count()
    test.skip(cardsBefore === 0, 'No folders — seed data required for view toggle')

    await page.locator(TOGGLE).first().click()
    await page.waitForTimeout(500)

    // STRONG: cards are replaced by table rows, and the icon flips to card-view
    await expect(page.locator(`${TOGGLE} .fa-card-view`).first()).toBeVisible()
    expect(await page.locator(TABLE_ROWS).count()).toBeGreaterThan(0)
    expect(await page.locator(CARD).count()).toBe(0)
  })

  test('toggling back restores the card grid', async ({ page }) => {
    const cardsBefore = await page.locator(CARD).count()
    test.skip(cardsBefore === 0, 'No folders — seed data required for view toggle')

    // grid → list
    await page.locator(TOGGLE).first().click()
    await page.waitForTimeout(500)
    expect(await page.locator(TABLE_ROWS).count()).toBeGreaterThan(0)

    // list → grid
    await page.locator(TOGGLE).first().click()
    await page.waitForTimeout(500)
    await expect(page.locator(`${TOGGLE} .fa-listView`).first()).toBeVisible()
    expect(await page.locator(CARD).count()).toBeGreaterThan(0)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: View preference persists across navigation / reload
// QA: Same folder records shown in both grid and list views (parity)
// QA: List view column actions (rename/delete) match grid card actions
