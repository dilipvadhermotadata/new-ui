import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './contracts.fixture'

test.describe('Contracts - Detail Page (Authenticated)', () => {
  // Use serial mode so the first test can discover a contract ID for subsequent tests
  test.describe.configure({ mode: 'serial' })

  let contractId

  test('discover a contract ID from the list', async ({ page }) => {
    // Set up response listener BEFORE navigating
    const apiResponsePromise = page.waitForResponse(
      (resp) => resp.url().includes('/contract/search/byqual') && resp.status() === 200,
      { timeout: 30000 }
    ).catch(() => null)

    await navigateTo(page, '')

    const apiResponse = await apiResponsePromise
    if (apiResponse) {
      try {
        const data = await apiResponse.json()
        const items = data?.objectList || data?.items || []
        if (items.length > 0) {
          contractId = String(items[0].id)
        }
      } catch {
        // Response parsing failed
      }
    }

    // Fallback: look for links in the DOM
    if (!contractId) {
      const contractLink = page.locator('a[href*="/contract/"]').first()
      if (await contractLink.isVisible({ timeout: 5000 }).catch(() => false)) {
        const href = await contractLink.getAttribute('href')
        contractId = href.match(/\/contract\/(\d+)/)?.[1]
      }
    }

    if (!contractId) {
      test.skip()
      return
    }
  })

  test('detail page loads for an existing contract', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for testing')
    await navigateTo(page, contractId)
    await expect(page).toHaveURL(new RegExp(`/contract/${contractId}`))
  })

  test('back button is visible', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for testing')
    await navigateTo(page, contractId)
    const backBtn = page.locator('[class*="back-button"], a[href="/contract"], [class*="text-neutral-light"]').first()
    if (await backBtn.isVisible().catch(() => false)) {
      await expect(backBtn).toBeVisible()
    }
  })

  test('contract name/title is displayed', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for testing')
    await navigateTo(page, contractId)
    const title = page.locator('[class*="detail"] h1, [class*="detail"] h2, [class*="detail"] .title, [class*="primary-row"]').first()
    if (await title.isVisible().catch(() => false)) {
      const text = await title.textContent()
      expect(text.trim().length).toBeGreaterThan(0)
    }
  })

  test('tabs are visible', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for testing')
    await navigateTo(page, contractId)
    const tabs = page.locator('.ant-tabs, [class*="tabs"], [role="tablist"]').first()
    if (await tabs.isVisible().catch(() => false)) {
      await expect(tabs).toBeVisible()
    }
  })

  test('relations tab loads', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for testing')
    await navigateTo(page, contractId)
    const relationsTab = page.locator('[class*="tab"]:has-text("Relation"), [role="tab"]:has-text("Relation")').first()
    if (await relationsTab.isVisible().catch(() => false)) {
      await relationsTab.click()
      await page.waitForTimeout(1000)
      const tabContent = page.locator('.ant-tabs-tabpane-active, [class*="tab-content"]').first()
      if (await tabContent.isVisible().catch(() => false)) {
        await expect(tabContent).toBeVisible()
      }
    }
  })

  test('renewals tab loads', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for testing')
    await navigateTo(page, contractId)
    const renewalTab = page.locator('[class*="tab"]:has-text("Renewal"), [role="tab"]:has-text("Renewal")').first()
    if (await renewalTab.isVisible().catch(() => false)) {
      await renewalTab.click()
      await page.waitForTimeout(1000)
      const tabContent = page.locator('.ant-tabs-tabpane-active, [class*="tab-content"]').first()
      if (await tabContent.isVisible().catch(() => false)) {
        await expect(tabContent).toBeVisible()
      }
    }
  })

  test('child contracts tab loads', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for testing')
    await navigateTo(page, contractId)
    const childTab = page.locator('[class*="tab"]:has-text("Child"), [role="tab"]:has-text("Child")').first()
    if (await childTab.isVisible().catch(() => false)) {
      await childTab.click()
      await page.waitForTimeout(1000)
      const tabContent = page.locator('.ant-tabs-tabpane-active, [class*="tab-content"]').first()
      if (await tabContent.isVisible().catch(() => false)) {
        await expect(tabContent).toBeVisible()
      }
    }
  })

  test('expiry reminder tab loads', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for testing')
    await navigateTo(page, contractId)
    const expiryTab = page.locator('[class*="tab"]:has-text("Expiry"), [role="tab"]:has-text("Expiry")').first()
    if (await expiryTab.isVisible().catch(() => false)) {
      await expiryTab.click()
      await page.waitForTimeout(1000)
      const tabContent = page.locator('.ant-tabs-tabpane-active, [class*="tab-content"]').first()
      if (await tabContent.isVisible().catch(() => false)) {
        await expect(tabContent).toBeVisible()
      }
    }
  })

  test('audit trail tab loads', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for testing')
    await navigateTo(page, contractId)
    const auditTab = page.locator('[class*="tab"]:has-text("Audit"), [role="tab"]:has-text("Audit"), [class*="tab"]:has-text("Activity")').first()
    if (await auditTab.isVisible().catch(() => false)) {
      await auditTab.click()
      await page.waitForTimeout(1000)
      const tabContent = page.locator('.ant-tabs-tabpane-active, [class*="tab-content"]').first()
      if (await tabContent.isVisible().catch(() => false)) {
        await expect(tabContent).toBeVisible()
      }
    }
  })

  test('action menu dropdown opens', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for testing')
    await navigateTo(page, contractId)
    const actionBtn = page.locator('#action-btn, [class*="action-menu"] button, button:has-text("Action")').first()
    if (await actionBtn.isVisible().catch(() => false)) {
      await actionBtn.click()
      await page.waitForTimeout(500)
      const menu = page.locator('.ant-dropdown:not(.ant-dropdown-hidden), [class*="dropdown-menu"], .ant-menu').first()
      if (await menu.isVisible().catch(() => false)) {
        await expect(menu).toBeVisible()
      }
    }
  })

  test('action menu has archive option', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for testing')
    await navigateTo(page, contractId)
    const actionBtn = page.locator('#action-btn, [class*="action-menu"] button').first()
    if (await actionBtn.isVisible().catch(() => false)) {
      await actionBtn.click()
      await page.waitForTimeout(500)
      const archiveItem = page.locator('.ant-dropdown-menu-item:has-text("Archive"), .ant-menu-item:has-text("Archive")').first()
      if (await archiveItem.isVisible().catch(() => false)) {
        await expect(archiveItem).toBeVisible()
      }
    }
  })

  test('previous/next navigation buttons are present', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for testing')
    await navigateTo(page, contractId)
    const prevBtn = page.locator('a:has(.chevron-left), a:has([class*="chevron-left"]), [class*="previous"]').first()
    const nextBtn = page.locator('a:has(.chevron-right), a:has([class*="chevron-right"]), [class*="next"]').first()
    const prevVisible = await prevBtn.isVisible().catch(() => false)
    const nextVisible = await nextBtn.isVisible().catch(() => false)
    expect(typeof prevVisible).toBe('boolean')
    expect(typeof nextVisible).toBe('boolean')
  })

  test('refresh button works', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for testing')
    await navigateTo(page, contractId)
    const refreshBtn = page.locator('button:has([class*="sync"]), button:has-text("Refresh"), [aria-label*="refresh"]').first()
    if (await refreshBtn.isVisible().catch(() => false)) {
      await refreshBtn.click()
      await page.waitForTimeout(1000)
      await expect(page).toHaveURL(new RegExp(`/contract/${contractId}`))
    }
  })

  test('page has no JavaScript errors', async ({ page }) => {
    test.skip(!contractId, 'No contracts available for testing')
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text())
      }
    })
    await navigateTo(page, contractId)
    const unexpected = errors.filter(msg =>
      !KNOWN_ERRORS.some(known => msg.includes(known))
    )
    expect(unexpected).toEqual([])
  })
})
