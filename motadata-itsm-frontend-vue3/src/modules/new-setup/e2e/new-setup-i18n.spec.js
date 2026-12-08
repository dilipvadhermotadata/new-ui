import { test, expect } from '@playwright/test'
import {
  navigateToSetup,
  waitForSetupLoad,
  TITLE_TEXT,
  PROGRESS_LABEL,
  SKIP_LINK_TEXT,
} from './new-setup.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * The Setup Center is almost entirely translated copy, so a broken i18n loader
 * would be highly visible here. These tests pin the page's high-traffic strings
 * to resolved English fragments AND guard against raw key-like strings.
 * All expected strings were captured live from the QA server.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Setup Center — i18n / Content Rendering (Authenticated)', () => {
  test('title renders a translated string, not a raw key', async ({ page }) => {
    await navigateToSetup(page)
    await waitForSetupLoad(page)
    const title = page.getByText(TITLE_TEXT, { exact: false }).first()
    await expect(title).toBeVisible()
    const text = (await title.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Title "${text}" looks like a raw i18n key`
    ).toBeFalsy()
    expect(text).toMatch(/Setup Center/i)
  })

  test('overall-progress label is translated', async ({ page }) => {
    await navigateToSetup(page)
    await waitForSetupLoad(page)
    const label = page.getByText(PROGRESS_LABEL, { exact: false }).first()
    await expect(label).toBeVisible()
    const text = (await label.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Progress label "${text}" looks like a raw key`
    ).toBeFalsy()
  })

  test('skip-setup link renders translated copy', async ({ page }) => {
    await navigateToSetup(page)
    await waitForSetupLoad(page)
    const skip = page.getByText(SKIP_LINK_TEXT, { exact: false }).first()
    await expect(skip).toBeVisible()
    const text = (await skip.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Skip link "${text}" looks like a raw key`
    ).toBeFalsy()
    expect(text).toMatch(/Skip/i)
  })

  test('capability-card titles render translated names', async ({ page }) => {
    await navigateToSetup(page)
    await waitForSetupLoad(page)
    // Live-captured card titles — each is a translated capability name.
    for (const label of ['Request Management', 'Automation', 'Users']) {
      const el = page.getByText(label, { exact: false }).first()
      await expect(el, `card "${label}" should render`).toBeVisible()
    }
  })

  test('description renders a translated sentence, not a raw key', async ({
    page,
  }) => {
    await navigateToSetup(page)
    await waitForSetupLoad(page)
    // Live-captured: "Complete the setup steps to get your ServiceOps ...".
    const desc = page
      .getByText('Complete the setup steps', { exact: false })
      .first()
    await expect(desc).toBeVisible()
    const text = (await desc.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Description "${text}" looks like a raw key`
    ).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all Setup Center copy translates
// QA: Each card's section/row labels + duration text translate consistently
// QA: "Mark as Completed" / "View Documentation" buttons translate
