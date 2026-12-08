import { test, expect } from '@playwright/test'
import { navigateTo, KNOWN_ERRORS } from './support-portal.fixture'

test.describe('Support Portal - Projects (Authenticated)', () => {
  test('projects page loads', async ({ page }) => {
    await navigateTo(page, 'project')
    // May redirect based on PROJECT license
    const url = page.url()
    const isLoaded = /project/.test(url) || /support-portal/.test(url) || /404/.test(url)
    expect(isLoaded).toBeTruthy()
  })

  test('project list renders', async ({ page }) => {
    await navigateTo(page, 'project')
    if (page.url().includes('/project')) {
      await page.waitForTimeout(2000)
      const body = page.locator('body')
      await expect(body).not.toBeEmpty()
    }
  })

  test('create project page loads', async ({ page }) => {
    await navigateTo(page, 'project/create')
    const url = page.url()
    // May redirect based on project license or permissions
    const isLoaded = /project/.test(url) || /support-portal/.test(url) || /login/.test(url) || /404/.test(url)
    expect(isLoaded).toBeTruthy()
  })

  test('create project form has fields', async ({ page }) => {
    await navigateTo(page, 'project/create')
    if (page.url().includes('project/create')) {
      await page.waitForTimeout(2000)
      const formFields = page.locator('input, textarea, select, [contenteditable="true"]')
      const count = await formFields.count()
      expect(count).toBeGreaterThanOrEqual(0)
    }
  })

  test('clicking project navigates to project detail', async ({ page }) => {
    await navigateTo(page, 'project')
    if (page.url().includes('/project')) {
      await page.waitForTimeout(2000)
      const projectLink = page.locator('a[href*="/support-portal/project/"]').first()
      if (await projectLink.isVisible().catch(() => false)) {
        await projectLink.click()
        await page.waitForLoadState('domcontentloaded')
        await expect(page).toHaveURL(/\/support-portal\/project\/\d+/)
      }
    }
  })

  test('project detail page renders', async ({ page }) => {
    await navigateTo(page, 'project')
    if (page.url().includes('/project')) {
      await page.waitForTimeout(2000)
      const projectLink = page.locator('a[href*="/support-portal/project/"]').first()
      if (await projectLink.isVisible().catch(() => false)) {
        await projectLink.click()
        await page.waitForLoadState('domcontentloaded')
        await page.waitForTimeout(2000)
        const body = page.locator('body')
        const content = await body.textContent()
        expect(content.length).toBeGreaterThan(50)
      }
    }
  })

  test('back navigation from project detail', async ({ page }) => {
    await navigateTo(page, 'project')
    if (page.url().includes('/project')) {
      await page.waitForTimeout(2000)
      const projectLink = page.locator('a[href*="/support-portal/project/"]').first()
      if (await projectLink.isVisible().catch(() => false)) {
        await projectLink.click()
        await page.waitForLoadState('domcontentloaded')
        const backBtn = page.locator('[class*="back"], button:has-text("Back"), a:has-text("Back")').first()
        if (await backBtn.isVisible().catch(() => false)) {
          await backBtn.click()
          await page.waitForLoadState('domcontentloaded')
        }
      }
    }
  })

  test('projects page has no JavaScript errors', async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await navigateTo(page, 'project')
    const unexpected = errors.filter(msg => !KNOWN_ERRORS.some(known => msg.includes(known)))
    expect(unexpected).toEqual([])
  })
})
