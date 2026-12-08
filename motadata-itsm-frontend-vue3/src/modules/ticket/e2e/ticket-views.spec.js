import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  waitForKanbanLoad,
  waitForSplitViewLoad,
} from './ticket.fixture'
import { TicketListPage } from './TicketListPage'

/**
 * VIEW TOGGLE TESTS — Dev Owned (ticket type: request)
 *
 * Kanban + Split/Preview toggles are present (request-kanban-view.vue and
 * list-with-preview-layout.vue). Structural only: the toggles switch the view
 * and the view renders. Card data / drag-and-drop behaviour is QA.
 */
test.describe('Ticket Request — Kanban view (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('kanban toggle is visible and enabled', async ({ page }) => {
    const listPage = new TicketListPage(page)
    await expect(listPage.kanbanBtn).toBeVisible()
    await expect(listPage.kanbanBtn).toBeEnabled()
  })

  test('switching to kanban reveals the List View toggle', async ({ page }) => {
    const listPage = new TicketListPage(page)
    await listPage.switchToKanban()
    await expect(listPage.listViewBtn).toBeVisible()
  })

  test('kanban view keeps the search bar available', async ({ page }) => {
    const listPage = new TicketListPage(page)
    await listPage.switchToKanban()
    await waitForKanbanLoad(page)
    await expect(listPage.searchInput).toBeVisible()
  })

  test('kanban view has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      const listPage = new TicketListPage(page)
      await listPage.switchToKanban()
      await waitForKanbanLoad(page)
    })
  })
})

test.describe('Ticket Request — Split view (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('split view toggle is visible and enabled', async ({ page }) => {
    const listPage = new TicketListPage(page)
    await expect(listPage.splitViewBtn).toBeVisible()
    await expect(listPage.splitViewBtn).toBeEnabled()
  })

  test('switching to split view shows the preview panel', async ({ page }) => {
    const listPage = new TicketListPage(page)
    await listPage.switchToSplitView()
    await waitForSplitViewLoad(page)
    await expect(listPage.previewPanel).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Kanban drag-and-drop → moving a card changes record status
// QA: Split view → selecting a row shows that record's detail in the panel
// QA: View preference persists across reloads
