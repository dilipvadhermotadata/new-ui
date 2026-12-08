import { test, expect } from '@playwright/test'

/**
 * ACCESS CONTROL (GAP-FILL) — Dev Owned — runs in the GUEST project (no auth).
 *
 * Of the 3 gap routes:
 *   - reset-password          → public (meta.public) — guest must reach it
 *   - question-answer-portal  → public (meta.public) — guest must reach it
 *   - import-csv-batch/:module → protected — guest must NOT see the batch list
 */
test.describe('Support Portal (gaps) — Access Control (Guest)', () => {
  test('public reset-password page is reachable without auth', async ({ page }) => {
    await page.goto('/support-portal/reset-password', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    // STRONG: stays on the public route, not bounced to /login
    await expect(page).toHaveURL(/\/support-portal\/reset-password/)
    expect(new URL(page.url()).pathname).not.toMatch(/^\/login/)
  })

  test('public question-answer-portal page is reachable without auth', async ({ page }) => {
    await page.goto('/support-portal/question-answer-portal', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/support-portal\/question-answer-portal/)
    expect(new URL(page.url()).pathname).not.toMatch(/^\/login/)
  })

  test('protected import-csv-batch does not expose the batch list to a guest', async ({ page }) => {
    await page.goto('/support-portal/import-csv-batch/request', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    // STRONG: the guarded controls must NOT render for an unauthenticated user.
    const importBtn = page.getByRole('button', { name: /^Import Batch$/i }).first()
    const visible = await importBtn.isVisible({ timeout: 2000 }).catch(() => false)
    expect(visible, 'Guest saw the Import Batch control on a protected route').toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Guest deep-link to protected route → after login lands on intended page
