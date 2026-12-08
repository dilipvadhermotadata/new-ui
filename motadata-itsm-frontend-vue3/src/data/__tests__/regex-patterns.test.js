/**
 * Test type: Unit
 * Covers: regex-patterns.js — the predefined pattern catalogue offered in the custom
 * field Validation panel (ACF_002 §3) and the field-type scope gate (§8).
 */
import { describe, it, expect } from 'vitest'
import {
  commonRegexPatterns,
  findRegexPatternByValue,
  hasCatastrophicBacktrackingRisk,
  regexValidationSupportedFieldTypes,
  supportsRegexValidation,
} from '../regex-patterns'

// Sample values taken from the acceptance-criteria "Purpose" column.
const SAMPLES = {
  phone_number: { valid: ['+91 98765 43210', '9876543210'], invalid: ['abc', '12'] },
  email_address: {
    valid: ['john@company.com', 'a.b+c%d_e-f@sub.domain.co.uk'],
    invalid: ['john@company', 'john company.com', '@company.com', 'john@.com'],
  },
  numeric_only: { valid: ['0', '12345'], invalid: ['12a', '1.5', ''] },
  alphabetic_only: { valid: ['abcXYZ'], invalid: ['abc1', 'ab c'] },
  alphanumeric: { valid: ['abc123'], invalid: ['abc 123', 'abc-1'] },
  alphanumeric_with_spaces: { valid: ['abc 123'], invalid: ['abc-123'] },
  ipv4_address: { valid: ['172.16.15.185', '0.0.0.0'], invalid: ['256.1.1.1', '1.2.3'] },
  ipv6_address: {
    valid: ['2001:0db8:85a3:0000:0000:8a2e:0370:7334'],
    invalid: ['2001:db8::1', 'not-an-ip'],
  },
  date_dd_mm_yyyy: { valid: ['09-02-2026', '31-12-1999'], invalid: ['32-01-2026', '2026-02-09'] },
  postal_code: { valid: ['380015', 'SW1A 1AA'], invalid: ['AB', 'A'.repeat(11)] },
  mac_address: { valid: ['00:1A:2B:3C:4D:5E', '00-1A-2B-3C-4D-5E'], invalid: ['00:1A:2B:3C:4D'] },
  version_number: { valid: ['1.2', '2.4.1', '10.5.2.1'], invalid: ['1', '1.2.3.4.5'] },
  hexadecimal_value: { valid: ['#1A2B3C', '1a2b3c'], invalid: ['#1A2B3', 'GGGGGG'] },
  percentage: { valid: ['0', '100', '99.5'], invalid: ['101', '-1'] },
}

describe('regex-patterns', () => {
  it('exposes exactly the 14 patterns from the acceptance criteria', () => {
    expect(commonRegexPatterns).toHaveLength(14)
    expect(commonRegexPatterns.map((p) => p.key)).toEqual(Object.keys(SAMPLES))
  })

  it('gives every pattern a unique key and i18n keys for name and example', () => {
    const keys = commonRegexPatterns.map((p) => p.key)
    expect(new Set(keys).size).toBe(keys.length)
    commonRegexPatterns.forEach((p) => {
      expect(p.nameKey).toBe(`regex_pattern_${p.key}`)
      expect(p.exampleKey).toBe(`regex_pattern_${p.key}_example`)
    })
  })

  it('ships only patterns that compile', () => {
    commonRegexPatterns.forEach((p) => {
      expect(() => new RegExp(p.pattern)).not.toThrow()
    })
  })

  describe.each(commonRegexPatterns)('$key', ({ key, pattern }) => {
    const re = new RegExp(pattern)
    it.each(SAMPLES[key].valid)('accepts %s', (value) => {
      expect(re.test(value)).toBe(true)
    })
    it.each(SAMPLES[key].invalid)('rejects %s', (value) => {
      expect(re.test(value)).toBe(false)
    })
  })

  describe('findRegexPatternByValue', () => {
    it('finds the preset matching a stored pattern', () => {
      expect(findRegexPatternByValue('^[0-9]+$').key).toBe('numeric_only')
    })
    it('returns undefined for a hand-written pattern', () => {
      expect(findRegexPatternByValue('^EMP-[0-9]{5}$')).toBeUndefined()
      expect(findRegexPatternByValue(undefined)).toBeUndefined()
    })
  })

  describe('hasCatastrophicBacktrackingRisk', () => {
    it('flags a repetition nested inside an unbounded repetition', () => {
      ;['^(a+)+$', '^([a-z]*)*$', '(\\w+\\s?)*$', '^(a+){2,}$'].forEach((pattern) => {
        expect(hasCatastrophicBacktrackingRisk(pattern), pattern).toBe(true)
      })
    })

    it('clears every shipped preset — a false positive would warn on stock config', () => {
      commonRegexPatterns.forEach((preset) => {
        expect(hasCatastrophicBacktrackingRisk(preset.pattern), preset.key).toBe(false)
      })
    })

    it('does not read an escaped quantifier as a quantifier', () => {
      expect(hasCatastrophicBacktrackingRisk('^(a\\+)\\+$')).toBe(false)
    })

    it('does not flag a bounded outer repetition', () => {
      expect(hasCatastrophicBacktrackingRisk('^\\d+(?:\\.\\d+){1,3}$')).toBe(false)
    })

    it('is safe for non-string and empty input', () => {
      ;[undefined, null, '', 42, {}].forEach((value) => {
        expect(hasCatastrophicBacktrackingRisk(value)).toBe(false)
      })
    })
  })

  describe('supportsRegexValidation', () => {
    it('supports only the text field type', () => {
      expect(regexValidationSupportedFieldTypes).toEqual(['text'])
      expect(supportsRegexValidation('text')).toBe(true)
    })
    it('rejects other field types', () => {
      ;['textarea', 'richtextarea', 'number', 'dropdown', undefined].forEach((type) => {
        expect(supportsRegexValidation(type)).toBe(false)
      })
    })
  })
})
