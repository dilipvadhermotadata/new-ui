import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors } from './support-portal.fixture'

/**
 * SMOKE TESTS (GAP-FILL) — Dev Owned
 * Covers the 3 support-portal routes the original portal-wide suite missed:
 *   reset-password, question-answer-portal, import-csv-batch/:module
 *
 * Accuracy: URL assertion is STRONG; #app content floor catches blank pages;
 * JS-error assertion fails on any uncaught exception (minus KNOWN_ERRORS).
 */
test.describe('Support Portal (gaps) — Smoke (Authenticated)', () => {
  test('reset-password page loads with content', async ({ page }) => {
    await navigateTo(page, 'reset-password')
    await expect(page).toHaveURL(/\/support-portal\/reset-password/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('question-answer-portal page loads with content', async ({ page }) => {
    await navigateTo(page, 'question-answer-portal')
    await expect(page).toHaveURL(/\/support-portal\/question-answer-portal/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('import-csv-batch page loads with content', async ({ page }) => {
    await navigateTo(page, 'import-csv-batch/request')
    await expect(page).toHaveURL(/\/support-portal\/import-csv-batch\/request/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('the gap routes have no unexpected JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, 'reset-password')
      await navigateTo(page, 'question-answer-portal')
      await navigateTo(page, 'import-csv-batch/request')
    })
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
test.describe('Support Portal (gaps) — Browser refresh (Authenticated)', () => {
  test('refreshing reset-password stays on route with content', async ({ page }) => {
    await navigateTo(page, 'reset-password')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/support-portal\/reset-password/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing import-csv-batch stays on route with content', async ({ page }) => {
    await navigateTo(page, 'import-csv-batch/request')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/support-portal\/import-csv-batch\/request/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: reset-password full flow → password changed → can log in with new password
// QA: question-answer-portal → correct answers unlock account
// QA: import-csv-batch → import file → batch processes → records created
