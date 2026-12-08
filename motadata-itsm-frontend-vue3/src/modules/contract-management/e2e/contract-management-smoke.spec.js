import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  CONTRACT_TYPES_URL,
} from './contract-management.fixture.js'

test.describe('Contract Management — Smoke', () => {
  test('contract types page loads without JS errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, CONTRACT_TYPES_URL)
    })
    await expect(page).toHaveURL(/\/admin\/contract-management/)
    await expect(page.locator('#app')).not.toBeEmpty()
  })

  test('browser refresh on contract types keeps user on page', async ({ page }) => {
    await navigateTo(page, CONTRACT_TYPES_URL)
    await page.reload()
    await page.waitForFunction(
      () => {
        const app = document.querySelector('#app')
        return app && app.innerHTML.length > 100
      },
      { timeout: 15000 }
    )
    await expect(page).toHaveURL(/\/admin\/contract-management/)
    await expect(page.locator('#app')).not.toBeEmpty()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create contract type → verify it appears in list
// QA: Edit contract type → verify name change persists
// QA: Delete contract type → confirm dialog + removed from list
