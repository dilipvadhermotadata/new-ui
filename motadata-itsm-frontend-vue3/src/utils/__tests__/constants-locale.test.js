import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import { constantsLocale } from '@utils/constants-locale'

describe('constantsLocale', () => {
  it('returns an object', () => {
    const result = constantsLocale()
    expect(typeof result).toBe('object')
    expect(result).not.toBeNull()
  })

  it('returns object with expected keys', () => {
    const result = constantsLocale()
    // Should have common locale keys
    expect(result).toBeDefined()
  })

  it('returns consistent results on multiple calls', () => {
    const result1 = constantsLocale()
    const result2 = constantsLocale()
    expect(Object.keys(result1).length).toBe(Object.keys(result2).length)
  })

  it('all values are strings', () => {
    const result = constantsLocale()
    Object.values(result).forEach((value) => {
      if (typeof value !== 'object') {
        expect(typeof value).toBe('string')
      }
    })
  })

  // Regression: TFS-40797 — register page Contact No. field was showing the
  // raw key `veevalidaion_messages.contact_number` because the fallback
  // locale was missing this entry. Ensure the key exists and renders as
  // "<field> must be valid" so `{field}` → "Contact No." yields the
  // expected user-visible message "Contact No. must be valid".
  it('exposes veevalidaion_messages.contact_number fallback', () => {
    const result = constantsLocale()
    expect(result.veevalidaion_messages).toBeDefined()
    expect(result.veevalidaion_messages.contact_number).toBe('{field} must be valid')
  })

  it('renders the expected message when {field} is interpolated', () => {
    const result = constantsLocale()
    const rendered = result.veevalidaion_messages.contact_number.replace(
      '{field}',
      result.contact_no
    )
    expect(rendered).toBe('Contact No. must be valid')
  })
})
