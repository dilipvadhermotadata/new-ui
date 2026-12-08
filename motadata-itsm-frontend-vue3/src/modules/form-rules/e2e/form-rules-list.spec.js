import { test, expect } from '@playwright/test'
import {
  navigateToList,
  navigateToCustomScript,
  waitForListLoad,
  expectListResolved,
  SEARCH_API_RE,
  LIST_HEADER,
  CUSTOM_SCRIPT_HEADER,
} from './form-rules.fixture'

/**
 * LIST / HAPPY PATH — Dev Owned
 *
 * Verifies the form-rules list surface EXISTS and RESPONDS:
 *   - header + search + add-button render (Happy Path)
 *   - the page-load search API fires (API Integration)
 *   - the "Create ..." button opens the inline crud form (Navigation)
 *
 * Assertions are data-independent: the instance may or may not have rules, so
 * the list test requires exactly one of "rows" or the empty state rather than
 * pinning either. Headers are matched as regexes — see form-rules.fixture.js.
 */
test.describe('Form Rules — Task list (Authenticated)', () => {
  test('list renders header, search and add controls together', async ({ page }) => {
    await navigateToList(page)
    await waitForListLoad(page, LIST_HEADER)
    await expect(page.getByRole('heading', { name: LIST_HEADER })).toBeVisible()
    await expect(
      page.locator('input[placeholder="Select field to search..."]').first()
    ).toBeVisible()
    await expect(page.getByRole('button', { name: /Create Task Form Rule/i })).toBeVisible()
  })

  test('list page fires the form-rule search API', async ({ page }) => {
    // Live-confirmed call: POST /api/task/formrule/search/byqual?offset=0&size=1000.
    // Collect responses from the very start of the test via an event listener —
    // waitForResponse can miss a request that completes during goto's resolution,
    // so we record every matching byqual response instead.
    const byqual = []
    page.on('response', (resp) => {
      if (SEARCH_API_RE.test(resp.url()) && resp.request().method() === 'POST') {
        byqual.push(resp)
      }
    })
    await page.goto('/admin/form-rules/task', {
      waitUntil: 'domcontentloaded',
      timeout: 90000,
    })
    // Poll rather than sleep a fixed interval — against a cold Vite dev server
    // the list issues this call only after ~2700 module requests, well past any
    // hardcoded wait.
    await expect
      .poll(() => byqual.length, {
        timeout: 60000,
        message: 'form-rule search/byqual request never fired',
      })
      .toBeGreaterThan(0)
    // STRONG: the byqual search must return a non-error status — proves the
    // backend contract for the list is still wired.
    expect(byqual[0].status()).toBeLessThan(400)
  })

  test('Create button opens the inline form-rule form', async ({ page }) => {
    await navigateToList(page)
    await waitForListLoad(page, LIST_HEADER)
    const createBtn = page.getByRole('button', { name: /Create Task Form Rule/i })
    await expect(createBtn).toBeVisible()
    await createBtn.click()
    // STRONG: the crud form opens in a drawer with the rule Name input
    // (#name-input — live-confirmed). Anchoring on the field, not a generic
    // `.ant-form`, avoids the drawer-open animation flake.
    await expect(page.locator('#name-input input').first()).toBeVisible({
      timeout: 30000,
    })
  })

  test('list resolves to either rows or the empty state', async ({ page }) => {
    await navigateToList(page)
    await waitForListLoad(page, LIST_HEADER)
    // STRONG: exactly one of the two must be showing. Asserting the empty state
    // outright would only hold on an instance with no task rules; this holds
    // either way while still failing on a spinner that never resolves.
    await expectListResolved(page)
  })
})

test.describe('Form Rules — Custom script list (Authenticated)', () => {
  test('custom-script renders header, search and add controls', async ({ page }) => {
    await navigateToCustomScript(page)
    await waitForListLoad(page, CUSTOM_SCRIPT_HEADER)
    await expect(page.getByRole('heading', { name: CUSTOM_SCRIPT_HEADER })).toBeVisible()
    // Live-confirmed: #searchbox IS the <input> element itself (MInput renders
    // the id onto the input), not a wrapper — so locate it directly.
    await expect(page.locator('input#searchbox')).toBeVisible()
    await expect(page.getByRole('button', { name: /Create Custom Script/i })).toBeVisible()
  })

  test('custom-script Create button opens the inline form', async ({ page }) => {
    await navigateToCustomScript(page)
    await waitForListLoad(page, CUSTOM_SCRIPT_HEADER)
    const createBtn = page.getByRole('button', { name: /Create Custom Script/i })
    await expect(createBtn).toBeVisible()
    await createBtn.click()
    // The custom-script crud form opens in a drawer — anchor on a visible
    // input inside it surfacing after the click.
    await expect(page.locator('.ant-drawer-open input').first()).toBeVisible({
      timeout: 30000,
    })
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create a form rule → it appears in the list with the correct trigger
// QA: Search filters the rule list to matching names
// QA: Toggle a rule active/inactive → state persists on reload
// QA: Delete a rule → confirmation → row removed
// QA: Custom-script create → script body saved and re-opens with content
