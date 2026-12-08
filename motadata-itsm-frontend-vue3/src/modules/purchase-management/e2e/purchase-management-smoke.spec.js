import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  GL_CODE_URL,
  COST_CENTER_URL,
  ADDRESS_URL,
} from './purchase-management.fixture.js'

test.describe('Purchase Management — Smoke', () => {
  test('GL code page loads without JS errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, GL_CODE_URL)
    })
    await expect(page).toHaveURL(/\/admin\/purchase-management/)
    await expect(page.locator('#app')).not.toBeEmpty()
  })

  test('cost center page loads without JS errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, COST_CENTER_URL)
    })
    await expect(page).toHaveURL(/\/admin\/purchase-management/)
    await expect(page.locator('#app')).not.toBeEmpty()
  })

  test('address page loads without JS errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await navigateTo(page, ADDRESS_URL)
    })
    await expect(page).toHaveURL(/\/admin\/purchase-management/)
    await expect(page.locator('#app')).not.toBeEmpty()
  })

  test('browser refresh on GL code page keeps user on page', async ({ page }) => {
    await navigateTo(page, GL_CODE_URL)
    await page.reload()
    await page.waitForFunction(
      () => {
        const app = document.querySelector('#app')
        return app && app.innerHTML.length > 100
      },
      { timeout: 15000 }
    )
    await expect(page).toHaveURL(/\/admin\/purchase-management/)
    await expect(page.locator('#app')).not.toBeEmpty()
  })

  test('browser refresh on address page keeps user on page', async ({ page }) => {
    await navigateTo(page, ADDRESS_URL)
    await page.reload()
    await page.waitForFunction(
      () => {
        const app = document.querySelector('#app')
        return app && app.innerHTML.length > 100
      },
      { timeout: 15000 }
    )
    await expect(page).toHaveURL(/\/admin\/purchase-management/)
    await expect(page.locator('#app')).not.toBeEmpty()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create GL code → verify it appears in GL code list
// QA: Edit cost center → verify updated name persists
// QA: Delete address → verify confirmation dialog + removed from list
