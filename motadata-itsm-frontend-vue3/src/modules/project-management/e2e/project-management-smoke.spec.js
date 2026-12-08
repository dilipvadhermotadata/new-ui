import { test, expect } from '@playwright/test'
import {
  navigateTo, assertNoJsErrors,
  PROJECT_FORM_URL, CUSTOM_RULES_URL,
} from './project-management.fixture'

/**
 * SMOKE TESTS — Dev Owned
 * Verifies both admin config routes load, URL is correct, #app renders
 * real content (>500 chars), and no JS errors leak.
 */
test.describe('Project Management — Smoke (Authenticated)', () => {

  // ── Risk Type route ────────────────────────────────────────────────────────

  test('risk-type page loads at correct URL', async ({ page }) => {
    await navigateTo(page, 'risk-type')
    await expect(page).toHaveURL(/\/admin\/project-management\/risk-type/)
  })

  test('risk-type page #app renders real content', async ({ page }) => {
    await navigateTo(page, 'risk-type')
    const content = await page.locator('main').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('risk-type page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'risk-type'))
  })

  // ── Project Type route ─────────────────────────────────────────────────────

  test('project-type page loads at correct URL', async ({ page }) => {
    await navigateTo(page, 'project-type')
    await expect(page).toHaveURL(/\/admin\/project-management\/project-type/)
  })

  test('project-type page #app renders real content', async ({ page }) => {
    await navigateTo(page, 'project-type')
    const content = await page.locator('main').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('project-type page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateTo(page, 'project-type'))
  })

  // ── Project Form route ────────────────────────────────────────────────────

  test('project-form page loads at correct URL', async ({ page }) => {
    await page.goto(PROJECT_FORM_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main h4', { timeout: 15000 })
    await expect(page).toHaveURL(/\/admin\/form\/project/)
  })

  test('project-form page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(PROJECT_FORM_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('main h4', { timeout: 15000 })
    })
  })

  // ── Custom Rules (Project) route ───────────────────────────────────────────

  test('project-custom-rules page loads at correct URL', async ({ page }) => {
    await page.goto(CUSTOM_RULES_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('main h4', { timeout: 15000 })
    await expect(page).toHaveURL(/\/admin\/custom-rules/)
  })

  test('project-custom-rules page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, async () => {
      await page.goto(CUSTOM_RULES_URL, { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('main h4', { timeout: 15000 })
    })
  })
})

// ─── Browser Refresh — SPA Resilience ─────────────────────────────────────────
test.describe('Project Management — Browser refresh (Authenticated)', () => {

  test('refreshing risk-type page stays on route with content', async ({ page }) => {
    await navigateTo(page, 'risk-type')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/project-management\/risk-type/)
    const content = await page.locator('main').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })

  test('refreshing project-type page stays on route with content', async ({ page }) => {
    await navigateTo(page, 'project-type')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2500)
    await expect(page).toHaveURL(/\/admin\/project-management\/project-type/)
    const content = await page.locator('main').innerHTML()
    expect(content.length).toBeGreaterThan(500)
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Add risk type → appears in list + available in project create form
// QA: Add project type → appears in list + available in project create form
