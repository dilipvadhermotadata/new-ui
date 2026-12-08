import { test, expect } from '@playwright/test'
import {
  GROUP_TYPES,
  PRIMARY_TYPE,
  navigateToList,
  navigateToCreate,
  navigateToEdit,
  assertNoJsErrors,
} from './user-groups.fixture'

/**
 * USER GROUPS — SMOKE TESTS (Dev Owned)
 *
 * Every route is type-scoped via the `:groupType` path param (technician |
 * requester). The list route is exercised across BOTH types; the shared
 * create/edit form is smoke-tested on the primary type (technician).
 *
 * Accuracy: URL assertion is STRONG; JS-error assertion fails on any uncaught
 * exception; #app content uses a 500-char minimum to catch blank/error pages.
 */
test.describe('User Groups — Smoke: list route (Authenticated)', () => {
  for (const type of GROUP_TYPES) {
    test(`[${type}] list loads at the correct type-scoped URL`, async ({ page }) => {
      await navigateToList(page, type)
      await expect(page).toHaveURL(new RegExp(`/admin/user-groups/${type}$`))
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

test.describe('User Groups — Smoke: form routes (Authenticated)', () => {
  test('create form loads at /admin/user-groups/<type>/create', async ({ page }) => {
    await navigateToCreate(page, PRIMARY_TYPE)
    await expect(page).toHaveURL(new RegExp(`/admin/user-groups/${PRIMARY_TYPE}/create$`))
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('edit form (:id route) loads at /admin/user-groups/<type>/:id', async ({ page }) => {
    await navigateToEdit(page, 1, PRIMARY_TYPE)
    await expect(page).toHaveURL(new RegExp(`/admin/user-groups/${PRIMARY_TYPE}/1$`))
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('create form has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToCreate(page, PRIMARY_TYPE))
  })
})

// ─── Browser refresh — Industry Standard SPA Resilience ───────────────────────
// A hard reload must keep the user on the type-scoped route (catches the
// permission/groupType guard 404-redirecting on hydration).
test.describe('User Groups — Browser refresh (Authenticated)', () => {
  for (const type of GROUP_TYPES) {
    test(`[${type}] refreshing the list keeps the type-scoped route with content`, async ({ page }) => {
      await navigateToList(page, type)
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(2500)
      await expect(page).toHaveURL(new RegExp(`/admin/user-groups/${type}$`))
      const content = await page.locator('#app').innerHTML()
      expect(content.length).toBeGreaterThan(500)
    })
  }

  test('refreshing the edit form keeps the :id route with content', async ({ page }) => {
    await navigateToEdit(page, 1, PRIMARY_TYPE)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/admin/user-groups/${PRIMARY_TYPE}/1$`))
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Create → group appears in the list with the correct count
// QA: Edit → changes persist after reload
// QA: Delete → confirmation dialog + removed from list (only when canDelete)
// QA: Requester qualification-builder + preview drawer end-to-end
// QA: Permission matrix — admin.users / admin.user.users_groups gating
