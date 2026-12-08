import { test, expect } from '@playwright/test'
import { navigateToRegister, waitForRegisterForm } from './tenant-registration.fixture'

/**
 * I18N / CONTENT RENDERING — Dev Owned (Guest)
 *
 * An SPA must never render raw translation keys to users. If the i18n loader,
 * locale fallback, or key path breaks, this class of bugs is silent in unit
 * tests but visible to users. The registration form's field placeholders come
 * from `t('name')`, `t('email')`, … so they are the canonical i18n surface here.
 *
 * STRONG patterns:
 *   • toContainText / placeholder equality with the EXACT resolved English text.
 *   • Negative guard against key-like strings (lowercase_with_underscores.and.dots).
 */
const RAW_KEY_RE = /^[a-z][a-z0-9_.-]+$/

test.describe('Tenant Registration — i18n / Content Rendering (Guest)', () => {
  test('register heading renders the translated title, not a raw key', async ({
    page,
  }) => {
    await navigateToRegister(page)
    await waitForRegisterForm(page)
    const heading = page.getByRole('heading', { name: 'Register' }).first()
    await expect(heading).toBeVisible()
    await expect(heading).toContainText('Register')
    // STRONG negative — heading text must not look like a raw i18n key.
    const text = (await heading.textContent())?.trim() || ''
    expect(
      RAW_KEY_RE.test(text),
      `Heading text "${text}" looks like a raw i18n key`
    ).toBeFalsy()
  })

  test('form field placeholders render translated labels, not raw keys', async ({
    page,
  }) => {
    await navigateToRegister(page)
    await waitForRegisterForm(page)

    // MCP-captured placeholders, each backed by a t('…') call in the view.
    const expectedPlaceholders = [
      { id: '#name', text: 'Name' },
      { id: '#email', text: 'Email' },
      { id: '#contact-no', text: 'Contact No.' },
      { id: '#company-name', text: 'Company Name' },
    ]

    for (const field of expectedPlaceholders) {
      const input = page.locator(field.id).locator('input').first()
      // STRONG positive: exact resolved English placeholder.
      await expect(input).toHaveAttribute('placeholder', field.text)
      // STRONG negative: placeholder must not be a raw i18n key.
      const ph = (await input.getAttribute('placeholder')) || ''
      expect(
        RAW_KEY_RE.test(ph),
        `Placeholder "${ph}" for ${field.id} looks like a raw i18n key`
      ).toBeFalsy()
    }
  })
})

// ─── QA TESTS — Do not implement here ────────────────────────────────────────
// QA: Switch tenant locale to non-English → all visible strings translated
// QA: RTL languages render with mirrored layout
// QA: Validation error messages localised per active locale
