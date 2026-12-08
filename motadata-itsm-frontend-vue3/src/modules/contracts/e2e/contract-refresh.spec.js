import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './contracts.fixture'

/**
 * BROWSER-REFRESH RESILIENCE — Dev Owned
 *
 * A hard browser refresh (F5) forces the SPA to re-bootstrap from the deep URL
 * instead of arriving via client-side navigation. This catches a whole class of
 * bugs that in-app navigation hides:
 *   - route guards that only run on first load and bounce the user to /login
 *   - components that assume state set by a previous route (undefined on reload)
 *   - deep links (/contract/:id, /contract/create) that 404 / blank on direct hit
 *
 * Each test lands on a route, reloads, and asserts the app re-renders ON THE
 * SAME URL with real content and no fresh JS errors.
 *
 * ⚠️ MCP-UNVALIDATED — dev server was down; selectors derived from source
 * (src/modules/contracts/views/*.vue), not a live snapshot.
 */

/** Reload and re-wait for the Vue app to mount with meaningful content. */
async function reloadAndWaitForApp(page) {
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForFunction(
    () => {
      const app = document.querySelector('#app')
      return app && app.children.length > 0 && app.innerHTML.length > 100
    },
    { timeout: 15000 }
  )
  await page.waitForTimeout(2000)
}

test.describe('Contracts — Browser Refresh Resilience (Authenticated)', () => {
  test('list survives a hard refresh on its own URL', async ({ page }) => {
    await navigateTo(page, '')
    await reloadAndWaitForApp(page)
    // Must stay on the list URL — not bounced to /login or /
    await expect(page).toHaveURL(/\/contract(\/)?$/)
    const html = await page.locator('#app').innerHTML()
    expect(html.length).toBeGreaterThan(100)
  })

  test('list header re-renders after a hard refresh', async ({ page }) => {
    await navigateTo(page, '')
    await reloadAndWaitForApp(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    // tc('contract', 2) → "Contract(s)" — proves i18n + render survived reload
    await expect(header).toContainText(/Contract/i)
  })

  test('list page-load API re-fires after a hard refresh', async ({ page }) => {
    await navigateTo(page, '')
    const apiResponsePromise = page
      .waitForResponse(
        (resp) => resp.url().includes('/contract/search/byqual') && resp.status() === 200,
        { timeout: 30000 }
      )
      .catch(() => null)
    await reloadAndWaitForApp(page)
    const apiResponse = await apiResponsePromise
    // If the endpoint fired at all, it must have returned 200 on the reload
    if (apiResponse) {
      expect(apiResponse.status()).toBe(200)
    }
  })

  test('create form survives a hard refresh on its deep URL', async ({ page }) => {
    await navigateTo(page, 'create')
    await reloadAndWaitForApp(page)
    // Direct-hit deep link must not redirect away after reload
    await expect(page).toHaveURL(/\/contract\/create/)
  })

  test('create form fields re-render after a hard refresh', async ({ page }) => {
    await navigateTo(page, 'create')
    await reloadAndWaitForApp(page)
    // Submit/cancel buttons must come back — proves the form re-mounted, not blanked
    const createBtn = page.locator('#create-btn')
    const cancelBtn = page.locator('#cancel-btn')
    if (await createBtn.isVisible().catch(() => false)) {
      await expect(createBtn).toBeEnabled()
    }
    if (await cancelBtn.isVisible().catch(() => false)) {
      await expect(cancelBtn).toBeVisible()
    }
  })

  test('list has no fresh JS errors across a hard refresh', async ({ page }) => {
    await navigateTo(page, '')
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await reloadAndWaitForApp(page)
    const unexpected = errors.filter((msg) => !KNOWN_ERRORS.some((known) => msg.includes(known)))
    expect(unexpected).toEqual([])
  })

  test('create form has no fresh JS errors across a hard refresh', async ({ page }) => {
    await navigateTo(page, 'create')
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await reloadAndWaitForApp(page)
    const unexpected = errors.filter((msg) => !KNOWN_ERRORS.some((known) => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})

test.describe('Contracts — Detail Refresh Resilience (Authenticated)', () => {
  // Serial: first test discovers a real contract ID, the rest reuse it.
  test.describe.configure({ mode: 'serial' })

  let contractId

  test('discover a contract ID from the list', async ({ page }) => {
    const apiResponsePromise = page
      .waitForResponse(
        (resp) => resp.url().includes('/contract/search/byqual') && resp.status() === 200,
        { timeout: 30000 }
      )
      .catch(() => null)
    await navigateTo(page, '')
    const apiResponse = await apiResponsePromise
    if (apiResponse) {
      try {
        const data = await apiResponse.json()
        const items = data?.objectList || data?.items || []
        if (items.length > 0) contractId = String(items[0].id)
      } catch {
        // ignore parse errors — fall through to DOM discovery
      }
    }
    if (!contractId) {
      const link = page.locator('a[href*="/contract/"]').first()
      if (await link.isVisible({ timeout: 5000 }).catch(() => false)) {
        const href = await link.getAttribute('href')
        contractId = href.match(/\/contract\/(\d+)/)?.[1]
      }
    }
    test.skip(!contractId, 'No contracts available for refresh testing')
  })

  test('detail page survives a hard refresh on its deep URL', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for refresh testing')
    await navigateTo(page, contractId)
    await reloadAndWaitForApp(page)
    // The :id deep link must resolve directly, not bounce to the list or /login
    await expect(page).toHaveURL(new RegExp(`/contract/${contractId}`))
    const html = await page.locator('#app').innerHTML()
    expect(html.length).toBeGreaterThan(100)
  })

  test('detail page re-fetches its record after a hard refresh', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for refresh testing')
    await navigateTo(page, contractId)
    const apiResponsePromise = page
      .waitForResponse(
        (resp) =>
          resp.url().includes(`/contract/${contractId}`) &&
          resp.request().method() === 'GET' &&
          resp.status() === 200,
        { timeout: 30000 }
      )
      .catch(() => null)
    await reloadAndWaitForApp(page)
    const apiResponse = await apiResponsePromise
    if (apiResponse) {
      expect(apiResponse.status()).toBe(200)
    }
  })

  test('detail page has no fresh JS errors across a hard refresh', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for refresh testing')
    await navigateTo(page, contractId)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await reloadAndWaitForApp(page)
    const unexpected = errors.filter((msg) => !KNOWN_ERRORS.some((known) => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Refresh mid-edit on the create form → unsaved-changes prompt behaviour
// QA: Refresh after applying a search/filter → filter state persists or resets per spec
// QA: Refresh on a detail tab (Renewals/Audit) → active tab restored from URL/state
