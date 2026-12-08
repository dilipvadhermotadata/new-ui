import { test, expect } from '@playwright/test'
import { navigateToUrl, assertNoJsErrors, TEXT_INTELLIGENCE_URL } from './ai-studio.fixture'

/**
 * AI TEXT INTELLIGENCE — Dev Owned (Settings shape)
 *
 * A single page of feature-toggle cards (MSwitch each). Dev verifies the page
 * loads, the translated header + each feature card renders, and the toggle
 * controls are present and interactive. Toggle persistence / downstream effect
 * is QA.
 *
 * Features captured via MCP (6 cards):
 *   Similarity, Sentiment Analysis, Solution Assistant,
 *   Tone Enhancer, Summarizer, Response Generator
 */
const FEATURES = [
  'Similarity',
  'Sentiment Analysis',
  'Solution Assistant',
  'Tone Enhancer',
  'Summarizer',
  'Response Generator',
]

test.describe('AI Studio — Text Intelligence (Authenticated)', () => {
  test.beforeEach(async ({ page }) => {
    await navigateToUrl(page, TEXT_INTELLIGENCE_URL)
  })

  test('page loads at correct URL with translated header', async ({ page }) => {
    await expect(page).toHaveURL(/\/admin\/ai-text-intelligence/)
    await expect(page.getByRole('heading', { name: 'Text Intelligence' }).first()).toBeVisible()
  })

  test('all six feature cards render with their titles', async ({ page }) => {
    await page.waitForTimeout(1500)
    for (const feature of FEATURES) {
      await expect(
        page.getByRole('heading', { name: feature, exact: true }).first(),
        `Feature card "${feature}" did not render`,
      ).toBeVisible()
    }
  })

  test('feature toggle switches are present and interactive', async ({ page }) => {
    await page.waitForTimeout(1500)
    const switches = page.getByRole('switch')
    const count = await switches.count()
    // STRONG: one switch per feature card (6 captured via MCP)
    expect(count).toBeGreaterThanOrEqual(FEATURES.length)
    await expect(switches.first()).toBeEnabled()
  })

  test('page has no JavaScript errors', async ({ page }) => {
    await assertNoJsErrors(page, () => navigateToUrl(page, TEXT_INTELLIGENCE_URL))
  })
})

// ─── QA TESTS — Do not implement here ─────────────────────────────────────────
// QA: Toggle a feature off → reload → state persists
// QA: Disabling "Similarity" removes similar-request suggestions downstream
// QA: Each feature toggle PATCH fires and the correct flag is updated
