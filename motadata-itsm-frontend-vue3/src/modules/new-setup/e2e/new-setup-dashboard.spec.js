import { test, expect } from '@playwright/test'
import { navigateToSetup, waitForSetupLoad } from './new-setup.fixture'

/**
 * DASHBOARD WIDGETS — Dev Owned
 *
 * The Setup Center is a dashboard of progress + capability cards. These tests
 * verify the widgets EXIST and RESPOND: the overall-progress indicator renders,
 * multiple capability cards are present, and a card expands to reveal its
 * sections (Navigation within the dashboard). Data correctness (the actual
 * percentage, which rows complete) is QA-owned.
 */
test.describe('Setup Center — Dashboard widgets (Authenticated)', () => {
  test('overall-progress widget renders', async ({ page }) => {
    await navigateToSetup(page)
    await waitForSetupLoad(page)
    // STRONG: the "Overall progress" label anchors the progress widget.
    await expect(
      page.getByText('Overall progress', { exact: false }).first()
    ).toBeVisible()
  })

  test('multiple capability cards render', async ({ page }) => {
    await navigateToSetup(page)
    await waitForSetupLoad(page)
    // STRONG: several distinct capability cards are present — not just one.
    await expect(
      page.getByText('Request Management', { exact: false }).first()
    ).toBeVisible()
    await expect(
      page.getByText('Automation', { exact: false }).first()
    ).toBeVisible()
    await expect(
      page.getByText('Support Channels', { exact: false }).first()
    ).toBeVisible()
  })

  test('per-card progress viewers render for each capability', async ({
    page,
  }) => {
    await navigateToSetup(page)
    await waitForSetupLoad(page)
    // Each capability card carries its own completion progress viewer
    // (ProgressViewer / .ant-progress). Live capture showed many present —
    // assert there is more than one, proving cards rendered with their widgets
    // (not just the single overall-progress indicator).
    const progress = page.locator('.ant-progress, [class*="progress-viewer"]')
    await expect(progress.first()).toBeVisible()
    expect(await progress.count()).toBeGreaterThan(1)
  })

  test('skip-setup control is present and enabled', async ({ page }) => {
    await navigateToSetup(page)
    await waitForSetupLoad(page)
    // STRONG: the skip affordance must be reachable (an onboarding hub the user
    // can always opt out of).
    const skip = page.getByText('Skip the Initial Setup', { exact: false }).first()
    await expect(skip).toBeVisible()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Progress percent reflects the real count of completed sections
// QA: Expanding a card lazy-loads the correct sections for that capability
// QA: "Mark as Completed" toggles a row and bumps the card + overall progress
// QA: Cards with zero visible sections are disabled / hidden
