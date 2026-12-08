import { test, expect } from '@playwright/test'
import {
  navigateToList,
  navigateToCustomScript,
  waitForListLoad,
  LIST_HEADER,
  CUSTOM_SCRIPT_HEADER,
} from './form-rules.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned
 *
 * An SPA must never render raw translation keys to users. These tests pin the
 * form-rules list chrome to resolved English fragments AND guard against
 * key-like strings. All expected strings were captured live from the QA server.
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Form Rules — i18n / Content Rendering (Authenticated)', () => {
  test('task list header renders a translated string, not a raw key', async ({ page }) => {
    await navigateToList(page)
    await waitForListLoad(page, LIST_HEADER)
    const header = page.getByRole('heading', { name: LIST_HEADER }).first()
    await expect(header).toBeVisible()
    const text = (await header.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Header text "${text}" looks like a raw i18n key`).toBeFalsy()
    expect(text).toMatch(/Form Rules?/i)
  })

  test('task list Create button renders a translated label', async ({ page }) => {
    await navigateToList(page)
    await waitForListLoad(page, LIST_HEADER)
    // Live-captured button label: "Create Task Form Rule".
    const addBtn = page.getByRole('button', { name: /Create Task Form Rule/i })
    await expect(addBtn).toBeVisible()
    const text = (await addBtn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Create-button label "${text}" looks like a raw key`).toBeFalsy()
    expect(text).toMatch(/Create/i)
  })

  test('task list search placeholder is translated', async ({ page }) => {
    await navigateToList(page)
    await waitForListLoad(page, LIST_HEADER)
    // Live-captured FlotoSearchBar placeholder: "Select field to search...".
    const search = page.locator('input[placeholder="Select field to search..."]').first()
    await expect(search).toBeVisible()
    const placeholder = (await search.getAttribute('placeholder')) || ''
    expect(
      RAW_KEY_RE.test(placeholder),
      `Search placeholder "${placeholder}" looks like a raw key`
    ).toBeFalsy()
    expect(placeholder.toLowerCase()).toContain('search')
  })

  test('custom-script header + Create button render translated strings', async ({ page }) => {
    await navigateToCustomScript(page)
    await waitForListLoad(page, CUSTOM_SCRIPT_HEADER)
    const header = page.getByRole('heading', { name: CUSTOM_SCRIPT_HEADER }).first()
    await expect(header).toBeVisible()
    // Live-captured button label: "Create Custom Script".
    const addBtn = page.getByRole('button', { name: /Create Custom Script/i })
    await expect(addBtn).toBeVisible()
    const addText = (await addBtn.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(addText),
      `Create-button label "${addText}" looks like a raw key`
    ).toBeFalsy()
  })

  test('empty-state renders a translated "No Data Found" message', async ({ page }) => {
    await navigateToCustomScript(page)
    await waitForListLoad(page, CUSTOM_SCRIPT_HEADER)
    // Force the empty state with a search that cannot match, so the assertion
    // holds whether or not the instance has custom scripts. Asserting on the
    // unfiltered list would only pass on a freshly seeded environment.
    await page.locator('input#searchbox').fill('zzz-no-such-script-zzz')
    const empty = page.getByText('No Data Found', { exact: false }).first()
    await expect(empty).toBeVisible({ timeout: 15000 })
    const text = (await empty.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Empty-state "${text}" looks like a raw key`).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → list chrome + column labels translate
// QA: Action-type labels (set_value, show/hide) translate in the rule form
// QA: Custom-script editor labels translate consistently
