import { test, expect } from '@playwright/test'
import {
  TYPES,
  PRIMARY_TYPE,
  navigateToList,
  navigateToCreate,
  navigateToEdit,
  assertNoJsErrors,
} from './templates.fixture'

/**
 * TEMPLATES — SMOKE TESTS (Dev Owned)
 *
 * Every route is type-scoped (?type=request|problem|change|release). The param
 * is REQUIRED — missing/invalid → 404 — so every navigation includes it. The
 * list route is exercised across ALL FOUR types; the shared create/edit form is
 * smoke-tested on the primary type.
 *
 * Accuracy: URL assertion is STRONG; JS-error assertion fails on any uncaught
 * exception; #app content uses a 500-char minimum to catch blank/error pages.
 */
test.describe('Templates — Smoke: list route (Authenticated)', () => {
  for (const type of TYPES) {
    test(`[${type}] list loads at the correct type-scoped URL`, async ({ page }) => {
      await navigateToList(page, type)
      await expect(page).toHaveURL(new RegExp(`/admin/templates\\?type=${type}`))
    })

    test(`[${type}] list #app renders real content`, async ({ page }) => {
      await navigateToList(page, type)
      const content = await page.locator('#app').innerHTML()
      expect(content.length).toBeGreaterThan(500)
    })

    test(`[${type}] list has no JavaScript errors`, async ({ page }) => {
      await assertNoJsErrors(page, () => navigateToList(page, type))
    })
  }
})

test.describe('Templates — Smoke: form routes (Authenticated)', () => {
  test('create form loads at /admin/templates/create', async ({ page }) => {
    await navigateToCreate(page, PRIMARY_TYPE)
    await expect(page).toHaveURL(new RegExp(`/admin/templates/create\\?type=${PRIMARY_TYPE}`))
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('edit form (:id route) loads at /admin/templates/:id', async ({ page }) => {
    await navigateToEdit(page, 1, PRIMARY_TYPE)
    await expect(page).toHaveURL(new RegExp(`/admin/templates/1\\?type=${PRIMARY_TYPE}`))
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('create form has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToCreate(page, PRIMARY_TYPE))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// A hard reload must keep the user on the type-scoped route (catches the
// route-guard 404 redirect firing on hydration when the query param is dropped).
test.describe('Templates — Browser refresh (Authenticated)', () => {
  for (const type of TYPES) {
    test(`[${type}] refreshing the list keeps the type-scoped route with content`, async ({ page }) => {
      await navigateToList(page, type)
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2500)
      await expect(page).toHaveURL(new RegExp(`/admin/templates\\?type=${type}`))
      const content = await page.locator('#app').innerHTML()
      expect(content.length).toBeGreaterThan(500)
    })
  }

  test('refreshing the edit form keeps the :id route with content', async ({ page }) => {
    await navigateToEdit(page, 1, PRIMARY_TYPE)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/admin/templates/1\\?type=${PRIMARY_TYPE}`))
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create → template appears in the list with the correct count
// QA: Edit → changes persist after reload
// QA: Delete → confirmation dialog + removed from list
// QA: Duplicate (cloningId) → "Copy of …" template created
// QA: Per-module permission matrix — types hidden when license/role disallows
