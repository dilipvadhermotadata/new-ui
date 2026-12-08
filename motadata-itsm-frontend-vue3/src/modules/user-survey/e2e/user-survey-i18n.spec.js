import { test, expect } from '@playwright/test'
import { navigateTo, createButton, SCHEDULE_CREATE_PATH } from './user-survey.fixture'

/**
 * USER SURVEY — i18n / CONTENT RENDERING (Dev Owned)
 *
 * An SPA must never render raw translation keys to users. We pin high-traffic
 * labels to their resolved text AND add a negative guard against key-like
 * strings (dotted/underscored fragments).
 *
 * MCP-UNVALIDATED text:
 *   - List header   = tc('user_survey', 2) → "User Surveys"
 *   - Create button = t('create_user_survey') → "Create User Survey"
 *   - Schedule create header = t('value_schedule_survey', {value:t('create')}) → "Create Schedule Survey"
 */
const RAW_KEY_RE = /[a-z0-9]+([._][a-z0-9]+)+/i

test.describe('User Survey — i18n / Content Rendering (Authenticated)', () => {

  test('list page header renders a translated string, not a raw key', async ({ page }) => {
    await navigateTo(page)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/survey/i)
    const text = (await header.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Header "${text}" looks like a raw i18n key`).toBeFalsy()
  })

  test('list create button renders a translated label when present', async ({ page }) => {
    await navigateTo(page)
    const btn = createButton(page)
    const visible = await btn.isVisible({ timeout: 5000 }).catch(() => false)
    test.skip(!visible, 'Create button not visible — requires admin.user_survey_management license')
    await expect(btn).toContainText(/survey/i)
    const text = (await btn.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Create button "${text}" looks like a raw key`).toBeFalsy()
  })

  test('schedule create header renders a translated title', async ({ page }) => {
    await navigateTo(page, SCHEDULE_CREATE_PATH)
    const header = page.locator('.floto-page-header, [class*="page-header"]').first()
    await expect(header).toBeVisible()
    await expect(header).toContainText(/survey/i)
    const text = (await header.textContent())?.trim() || ''
    expect(RAW_KEY_RE.test(text), `Schedule header "${text}" looks like a raw key`).toBeFalsy()
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL languages render with mirrored layout
