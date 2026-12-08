import { test, expect } from '@playwright/test'
import {
  navigateTo,
  assertNoJsErrors,
  discoverIdFromApi,
  SCHEDULE_LIST_PATH,
  SCHEDULE_CREATE_PATH,
} from './user-survey.fixture'

/**
 * USER SURVEY — SMOKE TESTS (Dev Owned)
 *
 * Covers the routed pages: survey list, survey detail (:id), schedule-survey
 * list, and create-schedule-survey form. (Survey create is an inline drawer,
 * not a route.)
 *
 * Accuracy: URL assertion is STRONG; JS-error assertion fails on any uncaught
 * exception; #app content uses a 500-char minimum to catch blank/error pages.
 */
test.describe('User Survey — Smoke (Authenticated)', () => {

  // ── Survey list ─────────────────────────────────────────────────────────────

  test('survey list loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/admin\/user-survey\/?$/)
  })

  test('survey list #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('survey list has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Schedule-survey list ────────────────────────────────────────────────────

  test('schedule-survey list loads at correct URL', async ({ page }) => {
    await navigateTo(page, SCHEDULE_LIST_PATH)
    await expect(page).toHaveURL(/\/admin\/user-survey\/schedule-survey/)
  })

  test('schedule-survey list has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, SCHEDULE_LIST_PATH))
  })

  // ── Create-schedule-survey form ─────────────────────────────────────────────

  test('create-schedule-survey form loads at correct URL', async ({ page }) => {
    await navigateTo(page, SCHEDULE_CREATE_PATH)
    await expect(page).toHaveURL(/\/admin\/user-survey\/create-schedule-survey/)
  })

  test('create-schedule-survey form has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, SCHEDULE_CREATE_PATH))
  })

  // ── Survey detail ───────────────────────────────────────────────────────────

  test('survey detail loads at correct URL when a record exists', async ({ page }) => {
    const id = await discoverIdFromApi(page)
    test.skip(!id, 'No surveys in system — create at least one to enable this test')
    await navigateTo(page, id)
    await expect(page).toHaveURL(new RegExp(`/admin/user-survey/${id}`))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
test.describe('User Survey — Browser refresh (Authenticated)', () => {

  test('refreshing the survey list stays on list with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/user-survey\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the schedule-survey list stays on schedule list', async ({ page }) => {
    await navigateTo(page, SCHEDULE_LIST_PATH)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/user-survey\/schedule-survey/)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create survey → lands on detail → appears in list
// QA: Launch / cancel / copy / archive survey actions
// QA: Schedule survey recurrence runs and creates surveys
