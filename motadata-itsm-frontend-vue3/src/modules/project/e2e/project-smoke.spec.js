import { test, expect } from '@playwright/test'
import { navigateTo, assertNoJsErrors, ensureProjectExists } from './project.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Verifies every route entry-point loads, URL is correct, #app renders real
 * content (>500 chars rules out blank/error pages), and no JS errors leak.
 */
test.describe('Project — Smoke (Authenticated)', () => {

  // ── List route ─────────────────────────────────────────────────────────────

  test('list page loads at correct URL', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/project\/?$/)
  })

  test('list page #app renders real content', async ({ page }) => {
    await navigateTo(page)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('list page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page))
  })

  // ── Create route ───────────────────────────────────────────────────────────

  test('create page loads at correct URL', async ({ page }) => {
    await navigateTo(page, 'create')
    await expect(page).toHaveURL(/\/project\/create/)
  })

  test('create page #app renders real content', async ({ page }) => {
    await navigateTo(page, 'create')
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('create page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'create'))
  })

  // ── Detail / View route ────────────────────────────────────────────────────

  test('detail page loads at correct URL', async ({ page }) => {
    const id = await ensureProjectExists(page)
    test.skip(!id, 'No projects in system — create at least one to enable this test')
    await navigateTo(page, id)
    await expect(page).toHaveURL(new RegExp(`/project/${id}`))
  })

  test('detail page #app renders real content', async ({ page }) => {
    const id = await ensureProjectExists(page)
    test.skip(!id, 'No projects in system')
    await navigateTo(page, id)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('detail page has no JavaScript errors', async ({ page }) => {
    const id = await ensureProjectExists(page)
    test.skip(!id, 'No projects in system')
    await assertNoJsErrors(page, () => navigateTo(page, id))
  })

  // ── Edit (planning / Gantt) route ──────────────────────────────────────────

  test('edit-planning page loads at correct URL', async ({ page }) => {
    const id = await ensureProjectExists(page)
    test.skip(!id, 'No projects in system')
    await navigateTo(page, `edit/${id}`)
    await expect(page).toHaveURL(new RegExp(`/project/edit/${id}`))
  })

  test('edit-planning page has no JavaScript errors', async ({ page }) => {
    const id = await ensureProjectExists(page)
    test.skip(!id, 'No projects in system')
    await assertNoJsErrors(page, () => navigateTo(page, `edit/${id}`))
  })

  // ── Edit (project details) route ───────────────────────────────────────────

  test('edit-project page loads at correct URL', async ({ page }) => {
    const id = await ensureProjectExists(page)
    test.skip(!id, 'No projects in system')
    await navigateTo(page, `edit/${id}/project`)
    await expect(page).toHaveURL(new RegExp(`/project/edit/${id}/project`))
  })

  test('edit-project page has no JavaScript errors', async ({ page }) => {
    const id = await ensureProjectExists(page)
    test.skip(!id, 'No projects in system')
    await assertNoJsErrors(page, () => navigateTo(page, `edit/${id}/project`))
  })
})

// ─── Browser Refresh — Industry Standard SPA Resilience ───────────────────────
// Hard reload on every route. Catches store-hydration, route-guard, and
// bundle-splitting regressions that pure navigation tests miss.
test.describe('Project — Browser refresh (Authenticated)', () => {

  test('refreshing the list page stays on list with content', async ({ page }) => {
    await navigateTo(page)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/project\/?$/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the create page stays on create with form', async ({ page }) => {
    await navigateTo(page, 'create')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/project\/create/)
    const content = await page.locator('#app').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing the detail page stays on detail URL when a record exists', async ({ page }) => {
    const id = await ensureProjectExists(page)
    test.skip(!id, 'No projects in system')
    await navigateTo(page, id)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/project/${id}`))
  })

  test('refreshing the edit-planning page stays on planning URL', async ({ page }) => {
    const id = await ensureProjectExists(page)
    test.skip(!id, 'No projects in system')
    await navigateTo(page, `edit/${id}`)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(new RegExp(`/project/edit/${id}`))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Full project lifecycle — create → add tasks → close project
// QA: Role-based access — manager vs member vs viewer permissions
// QA: Gantt chart interactions — drag milestones, link dependencies
