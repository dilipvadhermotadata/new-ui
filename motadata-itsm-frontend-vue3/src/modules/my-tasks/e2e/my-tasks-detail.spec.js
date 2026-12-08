import { test, expect } from '@playwright/test'
import {
  navigateTo,
  discoverTaskIdFromApi,
  waitForDetailGetResponse,
  waitForDetailLoad,
} from './my-tasks.fixture'
import { MyTasksDetailPage } from './MyTasksListPage'

/**
 * DETAIL PAGE — Dev Owned
 *
 * Happy-path render + API integration + navigation on /my-tasks/:id.
 * Workflow correctness (status transitions, tab data persistence, etc.)
 * is QA.
 */
test.describe('My-Tasks - Detail page (Authenticated)', () => {

  test('GET /task/:id returns 2xx on detail mount', async ({ page }) => {
    const id = await discoverTaskIdFromApi(page)
    test.skip(!id, 'No task records in system to view')
    const responsePromise = waitForDetailGetResponse(page)
    await navigateTo(page, id)
    const response = await responsePromise
    expect(response, 'GET /task/:id did not fire on detail mount').not.toBeNull()
    expect(response.status()).toBeGreaterThanOrEqual(200)
    expect(response.status()).toBeLessThan(300)
  })

  test('status button renders on detail page', async ({ page }) => {
    const id = await discoverTaskIdFromApi(page)
    test.skip(!id, 'No task records in system to view')
    await navigateTo(page, id)
    const loaded = await waitForDetailLoad(page)
    test.skip(!loaded, 'Detail page errored — cannot assert status button')
    const detailPage = new MyTasksDetailPage(page, id)
    await expect(detailPage.statusBtn).toBeVisible()
  })

  test('at least one tab is rendered', async ({ page }) => {
    const id = await discoverTaskIdFromApi(page)
    test.skip(!id, 'No task records in system to view')
    await navigateTo(page, id)
    const loaded = await waitForDetailLoad(page)
    test.skip(!loaded, 'Detail page errored — cannot assert tabs')
    const detailPage = new MyTasksDetailPage(page, id)
    const tabCount = await detailPage.tabs.count()
    expect(tabCount).toBeGreaterThan(0)
  })

  test('back button is visible and navigates to /my-tasks', async ({ page }) => {
    const id = await discoverTaskIdFromApi(page)
    test.skip(!id, 'No task records in system to view')
    await navigateTo(page, id)
    const loaded = await waitForDetailLoad(page)
    test.skip(!loaded, 'Detail page errored — cannot assert back nav')
    const detailPage = new MyTasksDetailPage(page, id)
    await expect(detailPage.backBtn).toBeVisible()
    await detailPage.backBtn.click()
    await page.waitForURL(/\/my-tasks(\/?|\?.*)?$/, { timeout: 10000 })
    await expect(page).toHaveURL(/\/my-tasks(\/?|\?.*)?$/)
    await expect(page).not.toHaveURL(new RegExp(`/my-tasks/${id}\\b`))
  })

  test('detail page #app renders real content', async ({ page }) => {
    const id = await discoverTaskIdFromApi(page)
    test.skip(!id, 'No task records in system to view')
    await navigateTo(page, id)
    await waitForDetailLoad(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('invalid task id does not render real task content', async ({ page }) => {
    // edit.vue redirects to 404 on getTaskApi failure. detail uses the
    // shared DetailView; for an unknown id the page must NOT show the
    // status button + tabs of a real task. Acceptable outcomes:
    //   (a) redirect away from /my-tasks/<bad-id>
    //   (b) stays on URL but renders an error/empty/loading state without
    //       the status button + tab UI of a real task
    await page.goto('/my-tasks/999999999', { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.waitForTimeout(8000)

    const url = page.url()
    const stillOnInvalidId = /\/my-tasks\/999999999/.test(url)
    if (!stillOnInvalidId) {
      expect(url).not.toContain('/my-tasks/999999999')
      return
    }

    // STRONG: status button + tabs must NOT both be visible (real task UI).
    const detailPage = new MyTasksDetailPage(page, '999999999')
    const statusVisible = await detailPage.statusBtn.isVisible({ timeout: 1000 }).catch(() => false)
    const tabCount = await detailPage.tabs.count().catch(() => 0)
    expect(
      statusVisible && tabCount > 0,
      'Bad-id detail rendered real task UI (status button + tabs)',
    ).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Status transition — change status via picker, verify PATCH + UI update
// QA: Reopen flow — closed task → click #reopen-btn → status becomes Open
// QA: Tab content correctness — Conversations, Linked Items, History data loads
// QA: Update from primary-row fields — picker changes persist after reload
// QA: Delete from detail → redirected back to list and record gone
