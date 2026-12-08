import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, discoverIdFromList } from './change-model.fixture'

/**
 * SMOKE TESTS — Dev Owned (change-model / Transition Model, type: change)
 *
 * STRONG URL assertions, 500-char #app floor, JS-error capture.
 */
test.describe('Change Model — Smoke (Authenticated)', () => {

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/change-model\/change\/?$/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  test('create page loads at correct URL', async ({ page }) => {
    await navigateTo(page, 'create')
    await expect(page).toHaveURL(/\/admin\/change-model\/change\/create/)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })

  test('edit page loads at correct URL', async ({ page }) => {
    const id = await discoverIdFromList(page)
    test.skip(!id, 'No transition-model records for this type')
    await navigateTo(page, `edit/${id}`)
    await expect(page).toHaveURL(new RegExp(`/admin/change-model/change/edit/${id}`))
  })

  test('edit page has no JavaScript errors', async ({ page }) => {
    const id = await discoverIdFromList(page)
    test.skip(!id, 'No transition-model records for this type')
    await assertNoJsErrors(page, () => navigateTo(page, `edit/${id}`))
  })
})

// ─── Browser refresh — SPA Resilience ─────────────────────────────────────────
test.describe('Change Model — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/change-model\/change\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with the Create button', async ({ page }) => {
    await navigateTo(page, 'create')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/change-model\/change\/create/)
    await expect(page.getByRole('button', { name: 'Create', exact: true }).first()).toBeVisible()
  })

  test('refreshing the edit page stays on edit URL when a record exists', async ({ page }) => {
    const id = await discoverIdFromList(page)
    test.skip(!id, 'No transition-model records for this type')
    await navigateTo(page, `edit/${id}`)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/admin/change-model/change/edit/${id}`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Transition-model lifecycle (create → enable → apply to a change)
