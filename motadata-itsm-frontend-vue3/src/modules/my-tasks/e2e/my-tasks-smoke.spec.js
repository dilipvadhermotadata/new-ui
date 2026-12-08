import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverTaskIdFromApi,
} from './my-tasks.fixture'

/**
 * SMOKE TESTS — Dev Owned
 *
 * Broad coverage that every /my-tasks/* route loads, renders real content,
 * and is free of uncaught JS errors. Deeper behaviour lives in the
 * per-page specs (list, create, detail).
 */
test.describe('My-Tasks - Smoke (Authenticated)', () => {

  // ── /my-tasks (list) ──────────────────────────────────────────────────────

  test('list URL loads', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/my-tasks(\/?|\?.*)?$/)
  })

  test('list #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── /my-tasks/create ──────────────────────────────────────────────────────

  test('create URL loads', async ({ page }) => {
    await navigateTo(page, 'create')
    await expect(page).toHaveURL(/\/my-tasks\/create/)
  })

  test('create has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })

  // ── /my-tasks/edit/:id (skips if no seeded tasks) ─────────────────────────

  test('edit URL loads when a task exists', async ({ page }) => {
    const id = await discoverTaskIdFromApi(page)
    test.skip(!id, 'No task records in system to edit')
    await navigateTo(page, `edit/${id}`)
    await expect(page).toHaveURL(new RegExp(`/my-tasks/edit/${id}`))
  })

  // ── /my-tasks/:id (detail) ────────────────────────────────────────────────

  test('detail URL loads when a task exists', async ({ page }) => {
    const id = await discoverTaskIdFromApi(page)
    test.skip(!id, 'No task records in system to view')
    await navigateTo(page, id)
    await expect(page).toHaveURL(new RegExp(`/my-tasks/${id}`))
  })

  test('detail has no JavaScript errors when a task exists', async ({ page }) => {
    const id = await discoverTaskIdFromApi(page)
    test.skip(!id, 'No task records in system to view')
    await assertNoJsErrors(page, () => navigateTo(page, id))
  })
})

// ─── Browser behaviors — page refresh on every route ──────────────────────────
// Industry standard: every SPA route must survive a hard browser refresh.
// F5 reload exercises store rehydration, route guards, and bundle splitting.
test.describe('My-Tasks - Browser refresh (Authenticated)', () => {

  test('refreshing the list page keeps user on /my-tasks with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/my-tasks(\/?|\?.*)?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page keeps user on /my-tasks/create with form', async ({ page }) => {
    await navigateTo(page, 'create')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/my-tasks\/create/)
    await expect(page.locator('#create-btn')).toBeVisible()
  })

  test('refreshing the edit page keeps user on edit URL when a task exists', async ({ page }) => {
    const { discoverTaskIdFromApi } = await import('./my-tasks.fixture')
    const id = await discoverTaskIdFromApi(page)
    test.skip(!id, 'No task records in system to edit')
    await navigateTo(page, `edit/${id}`)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/my-tasks/edit/${id}`))
  })

  test('refreshing the detail page keeps user on detail URL when a task exists', async ({ page }) => {
    const { discoverTaskIdFromApi } = await import('./my-tasks.fixture')
    const id = await discoverTaskIdFromApi(page)
    test.skip(!id, 'No task records in system to view')
    await navigateTo(page, id)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/my-tasks/${id}`))
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Smoke across different task moduleName query params (request/problem/change/...)
// QA: Performance — list page first paint under 2s with 100+ records
// QA: Kanban view smoke (toggle from list, columns render) — separate workflow
