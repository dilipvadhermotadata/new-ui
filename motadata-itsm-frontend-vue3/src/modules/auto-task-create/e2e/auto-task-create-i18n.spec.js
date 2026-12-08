import { test, expect } from '@playwright/test'
import { navigateTo } from './auto-task-create.fixture'

/**
 * i18n / CONTENT RENDERING — Dev Owned
 * Verifies translated strings render — no raw translation keys leak.
 * Raw key pattern: lowercase letters with dots/underscores (e.g. task_schedule.name)
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/

test.describe('Auto Task Create — i18n (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateTo(page)
  })

  test('page heading renders translated text, not raw key', async ({ page }) => {
    const heading = page.locator('h4').filter({ hasText: /Task Schedule/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text)).toBe(false)
    expect(text.length).toBeGreaterThan(2)
  })

  test('"Create Task Schedule" button renders translated text', async ({ page }) => {
    const btn = page.getByRole('button', { name: /Create Task Schedule/i }).first()
    await expect(btn).toBeVisible()
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text)).toBe(false)
  })

  test('table column headers render translated text', async ({ page }) => {
    const table = page.locator('table').first()
    const tableVisible = await table.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!tableVisible, 'Table not visible — no data or permission issue')
    const headers = page.locator('table thead th')
    const count = await headers.count()
    for (let i = 0; i < count; i++) {
      const text = (await headers.nth(i).textContent())?.trim() || ''
      if (text.length > 2) {
        expect(RAW_KEY_RE.test(text)).toBe(false)
      }
    }
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch UI language → all labels update correctly
// QA: Create form field labels translate correctly in alternate locale
