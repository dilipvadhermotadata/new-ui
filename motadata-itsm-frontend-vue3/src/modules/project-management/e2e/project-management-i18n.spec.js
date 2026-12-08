import { test, expect } from '@playwright/test'
import { navigateTo } from './project-management.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * MCP-confirmed heading text (live browser_snapshot):
 *   risk-type page  → h4 "Project Risk"
 *   project-type page → h4 "Project Types"
 *
 * STRONG patterns:
 *   - toContainText with exact English heading from MCP
 *   - Negative guard against raw i18n key patterns
 */
const RAW_KEY_RE = /^[a-z][a-z0-9]*[._][a-z0-9._]+$/i

test.describe('Project Management — i18n / Content Rendering (Authenticated)', () => {

  test('risk-type heading renders "Project Risk", not a raw key', async ({ page }) => {
    await navigateTo(page, 'risk-type')
    // MCP confirmed: h4 element with text "Project Risk"
    const heading = page.getByRole('heading', { name: /Project Risk/i }).first()
    await expect(heading).toBeVisible()
    await expect(heading).toContainText('Project Risk')
    const text = (await heading.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('project-type heading renders "Project Types", not a raw key', async ({ page }) => {
    await navigateTo(page, 'project-type')
    // MCP confirmed: h4 element with text "Project Types"
    const heading = page.getByRole('heading', { name: /Project Types/i }).first()
    await expect(heading).toBeVisible()
    await expect(heading).toContainText('Project Types')
    const text = (await heading.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Heading "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('risk-type "Add" trigger renders translated label', async ({ page }) => {
    await navigateTo(page, 'risk-type')
    // MCP confirmed: "Add Project risk" text label
    const addLabel = page.getByText('Add Project risk').first()
    await expect(addLabel).toBeVisible()
    const text = (await addLabel.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Add label "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('project-type "Add" trigger renders translated label', async ({ page }) => {
    await navigateTo(page, 'project-type')
    // MCP confirmed: "Add Project type" text label
    const addLabel = page.getByText('Add Project type').first()
    await expect(addLabel).toBeVisible()
    const text = (await addLabel.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Add label "${text}" looks like a raw i18n key`).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Switch locale → all headings and labels translated correctly
