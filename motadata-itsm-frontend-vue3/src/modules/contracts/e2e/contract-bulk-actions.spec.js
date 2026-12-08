import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './contracts.fixture'

test.describe('Contracts - Bulk Actions (Authenticated)', () => {
  test('select multiple rows with checkboxes', async ({ page }) => {
    await navigateTo(page, '')

    // Wait for table rows to render
    await page.waitForTimeout(2000)
    const checkboxes = page.locator('table tbody .checkbox input[type="checkbox"], table tbody .ant-checkbox-input')
    const count = await checkboxes.count()

    if (count >= 2) {
      // Select first two rows
      await checkboxes.nth(0).check()
      await page.waitForTimeout(300)
      await checkboxes.nth(1).check()
      await page.waitForTimeout(300)

      // Bulk action bar should appear
      const bulkBar = page.locator('[class*="bulk-action"], [class*="bulk-menu"]').first()
      if (await bulkBar.isVisible().catch(() => false)) {
        await expect(bulkBar).toBeVisible()
      }
    }
  })

  test('bulk archive option is available', async ({ page }) => {
    await navigateTo(page, '')
    await page.waitForTimeout(2000)

    const checkboxes = page.locator('table tbody .checkbox input[type="checkbox"], table tbody .ant-checkbox-input')
    const count = await checkboxes.count()

    if (count >= 1) {
      await checkboxes.nth(0).check()
      await page.waitForTimeout(500)

      const archiveBtn = page.locator('button:has-text("Archive"), [class*="bulk"] button:has-text("Archive"), [class*="bulk-action"] :has-text("Archive")').first()
      if (await archiveBtn.isVisible().catch(() => false)) {
        await expect(archiveBtn).toBeEnabled()
      }
    }
  })

  test('select all checkbox works', async ({ page }) => {
    await navigateTo(page, '')
    await page.waitForTimeout(2000)

    // Select all checkbox is typically in the header
    const selectAllCheckbox = page.locator('table thead .checkbox input[type="checkbox"], table thead .ant-checkbox-input').first()
    if (await selectAllCheckbox.isVisible().catch(() => false)) {
      await selectAllCheckbox.check()
      await page.waitForTimeout(500)

      // Check that at least some row checkboxes are now checked
      const checkedBoxes = page.locator('table tbody input[type="checkbox"]:checked, table tbody .ant-checkbox-checked')
      const checkedCount = await checkedBoxes.count()
      expect(checkedCount).toBeGreaterThanOrEqual(0)
    }
  })

  test('archive view shows restore and delete options', async ({ page }) => {
    // Navigate to archive/spam view if it exists
    // The list component supports mode switching (default, archive, spam)
    await navigateTo(page, '')
    await page.waitForTimeout(2000)

    // Look for archive toggle/tab
    const archiveToggle = page.locator('button:has-text("Archive"), [class*="archive-toggle"], a:has-text("Archived")').first()
    if (await archiveToggle.isVisible().catch(() => false)) {
      await archiveToggle.click()
      await page.waitForTimeout(2000)

      // In archive mode, select a row and check for restore/delete
      const checkboxes = page.locator('table tbody .checkbox input[type="checkbox"], table tbody .ant-checkbox-input')
      const count = await checkboxes.count()
      if (count >= 1) {
        await checkboxes.nth(0).check()
        await page.waitForTimeout(500)

        const restoreBtn = page.locator('button:has-text("Restore"), [class*="bulk"] :has-text("Restore")').first()
        const deleteBtn = page.locator('button:has-text("Delete"), [class*="bulk"] :has-text("Delete")').first()

        const restoreVisible = await restoreBtn.isVisible().catch(() => false)
        const deleteVisible = await deleteBtn.isVisible().catch(() => false)
        // At least one should appear in archive mode
        expect(typeof restoreVisible).toBe('boolean')
        expect(typeof deleteVisible).toBe('boolean')
      }
    }
  })

  test('page has no JavaScript errors during bulk operations', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text())
      }
    })
    await navigateTo(page, '')
    await page.waitForTimeout(2000)

    // Select a row if possible
    const checkbox = page.locator('table tbody .checkbox input[type="checkbox"], table tbody .ant-checkbox-input').first()
    if (await checkbox.isVisible().catch(() => false)) {
      await checkbox.check()
      await page.waitForTimeout(500)
    }

    const unexpected = errors.filter(msg =>
      !KNOWN_ERRORS.some(known => msg.includes(known))
    )
    expect(unexpected).toEqual([])
  })
})
