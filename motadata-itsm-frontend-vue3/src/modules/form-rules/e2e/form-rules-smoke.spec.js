import { test, expect } from '@playwright/test'
import {
  navigateToList,
  navigateToCustomScript,
  waitForListLoad,
  assertNoJsErrors,
  LIST_HEADER,
  CUSTOM_SCRIPT_HEADER,
} from './form-rules.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * Pins both form-rules list surfaces:
 *   - URL is reached (toHaveURL — STRONG)
 *   - #app paints real content (≥500 chars rules out blank/error pages)
 *   - the page header renders (proves the crud surface mounted)
 *   - no unexpected JS errors leak
 *
 * Headers are matched as regexes (LIST_HEADER / CUSTOM_SCRIPT_HEADER) because
 * the singular/plural wording has drifted before. Assertions stay structural —
 * never a row count, since the instance may or may not have rules.
 */
test.describe('Form Rules — Smoke (Authenticated)', () => {
  // ── Per-entity form-rules list (task) ──────────────────────────────────────

  test('task form-rules list loads at /admin/form-rules/task', async ({ page }) => {
    await navigateToList(page)
    await expect(page).toHaveURL(/\/admin\/form-rules\/task\/?$/)
  })

  test('task list #app renders real content', async ({ page }) => {
    await navigateToList(page)
    await waitForListLoad(page, LIST_HEADER)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('task list renders its page header', async ({ page }) => {
    await navigateToList(page)
    await waitForListLoad(page, LIST_HEADER)
    // STRONG: the "Task Form Rules" header proves the list view mounted.
    await expect(page.getByRole('heading', { name: LIST_HEADER })).toBeVisible()
  })

  test('task list has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToList(page))
  })

  // ── Custom-script automation list ──────────────────────────────────────────

  test('custom-script list loads at /admin/form-rules/custom-script', async ({ page }) => {
    await navigateToCustomScript(page)
    await expect(page).toHaveURL(/\/admin\/form-rules\/custom-script\/?$/)
  })

  test('custom-script #app renders real content', async ({ page }) => {
    await navigateToCustomScript(page)
    await waitForListLoad(page, CUSTOM_SCRIPT_HEADER)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('custom-script renders its page header', async ({ page }) => {
    await navigateToCustomScript(page)
    await waitForListLoad(page, CUSTOM_SCRIPT_HEADER)
    await expect(page.getByRole('heading', { name: CUSTOM_SCRIPT_HEADER })).toBeVisible()
  })

  test('custom-script has no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToCustomScript(page))
  })
})

// ─── Browser refresh — SPA resilience (Industry Standard) ────────────────────
test.describe('Form Rules — Browser refresh (Authenticated)', () => {
  test('refreshing the task list stays on the route with its header', async ({ page }) => {
    await navigateToList(page)
    await waitForListLoad(page, LIST_HEADER)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await waitForListLoad(page, LIST_HEADER)
    await expect(page).toHaveURL(/\/admin\/form-rules\/task\/?$/)
    // STRONG: header survives the reload — the param route re-hydrates.
    await expect(page.getByRole('heading', { name: LIST_HEADER })).toBeVisible()
  })

  test('refreshing custom-script stays on the route with its header', async ({ page }) => {
    await navigateToCustomScript(page)
    await waitForListLoad(page, CUSTOM_SCRIPT_HEADER)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await waitForListLoad(page, CUSTOM_SCRIPT_HEADER)
    await expect(page).toHaveURL(/\/admin\/form-rules\/custom-script\/?$/)
    await expect(page.getByRole('heading', { name: CUSTOM_SCRIPT_HEADER })).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create a form rule with a set_value action → value applies on the form
// QA: Create a show/hide action rule → target field visibility toggles
// QA: Create a custom-script rule → script runs on form load/field change
// QA: Reorder rules via drag → execution order persists
// QA: Permission matrix — technician vs admin on /admin/form-rules/:moduleName
