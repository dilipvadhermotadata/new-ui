import { describe, it, expect } from 'vitest'
import { hasValueInAllowAndIgnore } from '../email-filter-rules'

describe('hasValueInAllowAndIgnore', () => {
  it('returns false for missing rules', () => {
    expect(hasValueInAllowAndIgnore(undefined)).toBe(false)
  })

  it('returns false when allow and ignore lists do not overlap', () => {
    expect(
      hasValueInAllowAndIgnore({
        allowEmails: ['vip@spam.com'],
        ignoreDomains: ['spam.com'],
      })
    ).toBe(false)
  })

  it('detects the same email in both lists, ignoring case and spaces', () => {
    expect(
      hasValueInAllowAndIgnore({
        allowEmails: [' Boss@Corp.com'],
        ignoreEmails: ['boss@corp.com'],
      })
    ).toBe(true)
  })

  it('detects the same domain in both lists', () => {
    expect(
      hasValueInAllowAndIgnore({
        allowDomains: ['corp.com'],
        ignoreDomains: ['CORP.com'],
      })
    ).toBe(true)
  })
})
