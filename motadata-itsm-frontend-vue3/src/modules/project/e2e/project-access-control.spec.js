import { test, expect } from '@playwright/test'
import { navigateTo, ensureProjectExists } from './project.fixture'

/**
 * ACCESS CONTROL TESTS — Dev Owned
 * Runs WITH auth (authenticated project — login required for all project routes).
 * Verifies that authenticated users can reach every project route without being
 * redirected or blocked. STRONG assertion: URL stays on the expected route.
 */
test.describe('Project — Access Control (Authenticated)', () => {

  test('authenticated user can access project list route', async ({ page }) => {
    await navigateTo(page)
    await expect(page).toHaveURL(/\/project\/?$/)
    // STRONG: must not have been redirected away
    expect(page.url()).not.toContain('/login')
    expect(page.url()).not.toContain('/support-portal')
  })

  test('authenticated user can access project create route', async ({ page }) => {
    await navigateTo(page, 'create')
    await expect(page).toHaveURL(/\/project\/create/)
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access project detail route', async ({ page }) => {
    const id = await ensureProjectExists(page)
    test.skip(!id, 'No projects in system — create one to enable this test')
    await navigateTo(page, id)
    await expect(page).toHaveURL(new RegExp(`/project/${id}`))
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access edit-planning route', async ({ page }) => {
    const id = await ensureProjectExists(page)
    test.skip(!id, 'No projects in system')
    await navigateTo(page, `edit/${id}`)
    await expect(page).toHaveURL(new RegExp(`/project/edit/${id}`))
    expect(page.url()).not.toContain('/login')
  })

  test('authenticated user can access edit-project route', async ({ page }) => {
    const id = await ensureProjectExists(page)
    test.skip(!id, 'No projects in system')
    await navigateTo(page, `edit/${id}/project`)
    await expect(page).toHaveURL(new RegExp(`/project/edit/${id}/project`))
    expect(page.url()).not.toContain('/login')
  })

  test('page content is accessible (not blank) for authenticated user', async ({ page }) => {
    await navigateTo(page)
    const main = page.locator('main')
    await expect(main).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Role matrix — which roles can create/edit/delete/view projects
// QA: Project member visibility — private project hidden from non-members
// QA: Requester portal access — only own projects visible
