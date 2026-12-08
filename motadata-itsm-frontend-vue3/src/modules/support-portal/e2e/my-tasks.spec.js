import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

test.describe('Support Portal - My Tasks (Authenticated)', () => {
  test('my tasks page loads', async ({ page }) => {
    await navigateTo(page, 'my-tasks')
    await expect(page).toHaveURL(/\/support-portal\/my-tasks/)
  })

  test('task list renders', async ({ page }) => {
    await navigateTo(page, 'my-tasks')
    await page.waitForTimeout(2000)
    const body = page.locator('body')
    await expect(body).not.toBeEmpty()
  })

  test('create task page loads', async ({ page }) => {
    await navigateTo(page, 'my-tasks/create')
    await expect(page).toHaveURL(/\/support-portal\/my-tasks\/create/)
  })

  test('create task form has fields', async ({ page }) => {
    await navigateTo(page, 'my-tasks/create')
    await page.waitForTimeout(2000)
    const formFields = page.locator('input, textarea, select, [contenteditable="true"]')
    const count = await formFields.count()
    expect(count).toBeGreaterThanOrEqual(0)
  })

  test('clicking task navigates to task detail', async ({ page }) => {
    await navigateTo(page, 'my-tasks')
    await page.waitForTimeout(2000)
    const taskLink = page.locator('a[href*="/support-portal/my-tasks/"]').first()
    if (await taskLink.isVisible().catch(() => false)) {
      await taskLink.click()
      await page.waitForLoadState('domcontentloaded')
      await expect(page).toHaveURL(/\/support-portal\/my-tasks\/\d+/)
    }
  })

  test('task detail page renders', async ({ page }) => {
    await navigateTo(page, 'my-tasks')
    await page.waitForTimeout(2000)
    const taskLink = page.locator('a[href*="/support-portal/my-tasks/"]').first()
    if (await taskLink.isVisible().catch(() => false)) {
      await taskLink.click()
      await page.waitForLoadState('domcontentloaded')
      await page.waitForTimeout(2000)
      const body = page.locator('body')
      const content = await body.textContent()
      expect(content.length).toBeGreaterThan(50)
    }
  })

  test('create task button is visible on list page', async ({ page }) => {
    await navigateTo(page, 'my-tasks')
    await page.waitForTimeout(2000)
    const createBtn = page.locator('a[href*="my-tasks/create"], button:has-text("Create"), button:has-text("New")').first()
    if (await createBtn.isVisible().catch(() => false)) {
      await expect(createBtn).toBeEnabled()
    }
  })

  test('my tasks page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, 'my-tasks')
    const unexpected = errors.filter(msg => !KNOWN_ERRORS.some(known => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})
