import { test, expect } from '@playwright/test'
import { navigateTo, APPROVAL_CREATE_URL } from './approval.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 * MCP-confirmed headings and button labels (live browser_snapshot).
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Approval Workflow — i18n / Content Rendering (Authenticated)', () => {
  test('list heading renders "Approval Workflow", not a raw key', async ({ page }) => {
    await navigateTo(page)
    // MCP-confirmed: "Approval Workflow" heading
    const heading = page.locator('main').filter({ hasText: /Approval Workflow/i }).first()
    await expect(heading).toBeVisible()
    const text = (await heading.locator('h4, h3, h2').first().textContent())?.trim() || ''
    if (text) {
      expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('"Create Approval workflow" button label is not a raw key', async ({ page }) => {
    await navigateTo(page)
    const btn = page.getByText('Create Approval workflow').first()
    await expect(btn).toBeVisible()
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Button "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('create form heading renders "Create Approval Workflow"', async ({ page }) => {
    await page.goto(APPROVAL_CREATE_URL, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(2000)
    // MCP-confirmed: page heading "Create Approval Workflow"
    const heading = page.getByText('Create Approval Workflow').first()
    await expect(heading).toBeVisible()
    const text = (await heading.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Create heading "${text}" looks like raw key`).toBeFalsy()
  })

  test('module tab labels render translated strings', async ({ page }) => {
    await navigateTo(page)
    // MCP-confirmed module tabs
    await expect(page.getByRole('tab', { name: /Request/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /Problem/i }).first()).toBeVisible()
    await expect(page.getByRole('tab', { name: /Change/i }).first()).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch locale → all approval workflow headings and labels translate
