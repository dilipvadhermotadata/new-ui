import { test, expect } from '@playwright/test'
import { openWizard } from './serviceops-setup.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. The wizard's header,
 * its 5 step labels, and the step-1 content are pinned to their resolved
 * English text, plus a negative guard that none of them look like a raw i18n
 * key (lowercase_with_underscores). If the i18n loader / key path breaks, these
 * fail loudly — a class of bug that is silent in unit tests.
 *
 * STRONG patterns:
 *   - toContainText / exact getByRole name with the resolved English string
 *   - negative regex match against a raw-key pattern
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.]+$/

// Exact step-rail labels captured live via Playwright MCP.
const STEP_LABELS = ['Welcome', 'Branding', 'Email Setup', 'Technician Invite', 'Final Review']

test.describe('ServiceOps Setup — i18n / Content Rendering (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await openWizard(page)
  })

  test('wizard header renders the translated title, not a raw key', async ({ page }) => {
    const header = page.getByRole('heading', { level: 2, name: 'ServiceOps Setup' })
    await expect(header).toBeVisible()
    const text = ((await header.textContent()) || '').trim()
    expect(text).toBe('ServiceOps Setup')
    expect(RAW_KEY_RE.test(text), `Header "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('all 5 step labels render translated strings, not raw keys', async ({ page }) => {
    for (const label of STEP_LABELS) {
      // STRONG: each label resolves to its exact English word in the step rail.
      const stepLabel = page.locator('.ant-steps-item-title', { hasText: label }).first()
      await expect(stepLabel).toBeVisible()
      const text = ((await stepLabel.textContent()) || '').trim()
      expect(RAW_KEY_RE.test(text), `Step label "${text}" looks like a raw i18n key`).toBeFalsy()
    }
  })

  test('welcome step content renders translated heading and button', async ({ page }) => {
    // STRONG: resolved English heading + action button label.
    await expect(page.getByRole('heading', { level: 1, name: 'Welcome to ServiceOps' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Start Wizard' })).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all wizard strings translated
// QA: RTL languages render the step rail mirrored
