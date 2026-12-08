import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MAX_REGEX_TESTED_LENGTH } from '@data/regex-patterns'

// Mock dependencies before importing validations
vi.mock('@utils/get-module-translator', () => {
  // The ACF messages resolve to their shipped wording so that `{field}` interpolation is
  // actually exercised — a rule that forgets to pass the field name would otherwise look
  // identical to one that passes it, since every other key just echoes itself.
  const MESSAGES = {
    'veevalidaion_messages.custom_field_url': '{field} must be a valid URL',
    'veevalidaion_messages.short_text': 'Size of {field} must be less than {length}.',
    'veevalidaion_messages.ipV6': '{field} must be valid',
  }
  const translate = (key, params) => {
    const message = MESSAGES[key] || key
    if (params) {
      return Object.keys(params).reduce(
        (msg, k) => msg.replace(`{${k}}`, String(params[k])),
        message
      )
    }
    return message
  }
  return {
    getRootTranslator: vi.fn(() => translate),
    getRootPluaralTranslator: vi.fn(() => (key) => key),
    getModuleTranslator: vi.fn(() => (key) => key),
    getModulePluaralTranslator: vi.fn(() => (key) => key),
  }
})

vi.mock('@src/i18n', () => ({
  default: {
    global: {
      locale: { value: 'en' },
      messages: { value: { en: {} } },
      t: vi.fn((key) => key),
    },
  },
}))

vi.mock('vee-validate', () => {
  const rules = {}
  return {
    configure: vi.fn(),
    defineRule: vi.fn((name, fn) => {
      rules[name] = fn
    }),
    _rules: rules,
  }
})

// Import after mocks are set up
import { _rules } from 'vee-validate'
import {
  emailRegEx,
  urlRegEx,
  webhookEndpointUrlRegEx,
  validatePasswordWithPolicies,
} from '../validations'

// Helper to create a context object
const ctx = (field = 'testField', form = {}) => ({
  field,
  label: field,
  form,
})

describe('validations', () => {
  // ─── Exported regex constants ────────────────────────────
  describe('emailRegEx', () => {
    it('matches valid emails', () => {
      expect(emailRegEx.test('user@example.com')).toBe(true)
      expect(emailRegEx.test('name.last@domain.co.uk')).toBe(true)
      expect(emailRegEx.test('user+tag@example.org')).toBe(true)
    })
    it('rejects invalid emails', () => {
      expect(emailRegEx.test('notanemail')).toBe(false)
      expect(emailRegEx.test('@missing.com')).toBe(false)
      expect(emailRegEx.test('user@')).toBe(false)
    })
  })

  describe('urlRegEx', () => {
    it('matches valid URLs', () => {
      expect(urlRegEx.test('https://example.com')).toBe(true)
      expect(urlRegEx.test('http://sub.domain.com/path')).toBe(true)
    })
    it('rejects invalid URLs', () => {
      expect(urlRegEx.test('not a url')).toBe(false)
      expect(urlRegEx.test('ftp://example.com')).toBe(false)
    })
  })

  describe('webhookEndpointUrlRegEx', () => {
    it('matches valid webhook endpoint paths', () => {
      expect(webhookEndpointUrlRegEx.test('my_endpoint')).toBe(true)
      expect(webhookEndpointUrlRegEx.test('path-name')).toBe(true)
      expect(webhookEndpointUrlRegEx.test('')).toBe(true)
    })
    it('rejects invalid characters', () => {
      expect(webhookEndpointUrlRegEx.test('path/name')).toBe(false)
      expect(webhookEndpointUrlRegEx.test('path name')).toBe(false)
    })
  })

  // ─── required ──────────────────────────────────────────
  describe('required rule', () => {
    it('fails for null', () => {
      expect(_rules.required(null, [], ctx())).not.toBe(true)
    })
    it('fails for undefined', () => {
      expect(_rules.required(undefined, [], ctx())).not.toBe(true)
    })
    it('fails for empty string', () => {
      expect(_rules.required('', [], ctx())).not.toBe(true)
    })
    it('fails for whitespace-only string', () => {
      expect(_rules.required('   ', [], ctx())).not.toBe(true)
    })
    it('fails for empty array', () => {
      expect(_rules.required([], [], ctx())).not.toBe(true)
    })
    it('passes for non-empty string', () => {
      expect(_rules.required('hello', [], ctx())).toBe(true)
    })
    it('passes for non-empty array', () => {
      expect(_rules.required([1], [], ctx())).toBe(true)
    })
    it('passes for number', () => {
      expect(_rules.required(42, [], ctx())).toBe(true)
    })
    it('passes for zero', () => {
      expect(_rules.required(0, [], ctx())).toBe(true)
    })
  })

  // ─── email ─────────────────────────────────────────────
  describe('email rule', () => {
    it('passes for empty value', () => {
      expect(_rules.email('', [], ctx())).toBe(true)
    })
    it('passes for null', () => {
      expect(_rules.email(null, [], ctx())).toBe(true)
    })
    it('passes for valid email', () => {
      expect(_rules.email('test@example.com', [], ctx())).toBe(true)
    })
    it('fails for invalid email', () => {
      expect(_rules.email('not-email', [], ctx())).not.toBe(true)
    })
  })

  // ─── custom_url ────────────────────────────────────────
  describe('custom_url rule', () => {
    it('passes for empty value', () => {
      expect(_rules.custom_url('', [], ctx())).toBe(true)
    })
    it('passes for valid URL', () => {
      expect(_rules.custom_url('https://example.com', [], ctx())).toBe(true)
    })
    it('fails for invalid URL', () => {
      expect(_rules.custom_url('not a url', [], ctx())).not.toBe(true)
    })
  })

  // ─── min ───────────────────────────────────────────────
  describe('min rule', () => {
    it('passes for empty value', () => {
      expect(_rules.min('', [3], ctx())).toBe(true)
    })
    it('passes when length >= min', () => {
      expect(_rules.min('abc', [3], ctx())).toBe(true)
      expect(_rules.min('abcd', [3], ctx())).toBe(true)
    })
    it('fails when length < min', () => {
      expect(_rules.min('ab', [3], ctx())).not.toBe(true)
    })
  })

  // ─── max ───────────────────────────────────────────────
  describe('max rule', () => {
    it('passes for empty value', () => {
      expect(_rules.max('', [3], ctx())).toBe(true)
    })
    it('passes when length <= max', () => {
      expect(_rules.max('abc', [3], ctx())).toBe(true)
      expect(_rules.max('ab', [3], ctx())).toBe(true)
    })
    it('fails when length > max', () => {
      expect(_rules.max('abcd', [3], ctx())).not.toBe(true)
    })
  })

  // ─── numeric ──────────────────────────────────────────
  describe('numeric rule', () => {
    it('passes for empty value', () => {
      expect(_rules.numeric('', [], ctx())).toBe(true)
    })
    it('passes for digits only', () => {
      expect(_rules.numeric('123', [], ctx())).toBe(true)
    })
    it('fails for letters', () => {
      expect(_rules.numeric('12a', [], ctx())).not.toBe(true)
    })
    it('fails for decimal', () => {
      expect(_rules.numeric('12.5', [], ctx())).not.toBe(true)
    })
  })

  // ─── confirmed ────────────────────────────────────────
  describe('confirmed rule', () => {
    it('passes for empty value', () => {
      expect(_rules.confirmed('', ['password'], ctx())).toBe(true)
    })
    it('passes when values match via form context', () => {
      expect(_rules.confirmed('secret', ['password'], ctx('confirm', { password: 'secret' }))).toBe(
        true
      )
    })
    it('fails when values do not match', () => {
      expect(
        _rules.confirmed('secret', ['password'], ctx('confirm', { password: 'other' }))
      ).not.toBe(true)
    })
    it('compares against target param directly when not in form', () => {
      expect(_rules.confirmed('abc', ['abc'], ctx('confirm', {}))).toBe(true)
    })
  })

  // ─── regex ─────────────────────────────────────────────
  describe('regex rule', () => {
    it('passes for empty value', () => {
      expect(_rules.regex('', ['^\\d+$'], ctx())).toBe(true)
    })
    it('passes when pattern matches', () => {
      expect(_rules.regex('123', ['^\\d+$'], ctx())).toBe(true)
    })
    it('fails when pattern does not match', () => {
      expect(_rules.regex('abc', ['^\\d+$'], ctx())).not.toBe(true)
    })
  })

  // ─── valid_regex ───────────────────────────────────────
  describe('valid_regex rule', () => {
    it('passes for empty value', () => {
      expect(_rules.valid_regex('', [], ctx())).toBe(true)
    })
    it('fails for invalid regex syntax', () => {
      expect(_rules.valid_regex('[invalid', [], ctx())).not.toBe(true)
    })
    it('fails for plain string without regex metacharacters', () => {
      expect(_rules.valid_regex('plaintext', [], ctx())).not.toBe(true)
    })
    it('passes for valid regex with metacharacters', () => {
      expect(_rules.valid_regex('^test.*$', [], ctx())).toBe(true)
    })
  })

  // ─── custom_regex (ACF_002) ─────────────────────────────
  describe('custom_regex rule', () => {
    const pattern = '^[A-Za-z]{2,5}-?[0-9]{3,8}$'

    it('passes when no pattern is configured', () => {
      expect(_rules.custom_regex('anything', [undefined, undefined], ctx())).toBe(true)
    })
    it('passes for empty value so a non-mandatory field stays optional', () => {
      expect(_rules.custom_regex('', [pattern, undefined], ctx())).toBe(true)
      expect(_rules.custom_regex(null, [pattern, undefined], ctx())).toBe(true)
      expect(_rules.custom_regex(undefined, [pattern, undefined], ctx())).toBe(true)
    })
    it('passes when the value matches the pattern', () => {
      expect(_rules.custom_regex('EMP-12345', [pattern, undefined], ctx())).toBe(true)
    })
    it('returns the configured error message when the value does not match', () => {
      expect(_rules.custom_regex('nope', [pattern, 'Enter an employee ID.'], ctx())).toBe(
        'Enter an employee ID.'
      )
    })
    it('falls back to the default message when none is configured', () => {
      expect(_rules.custom_regex('nope', [pattern, ''], ctx())).toBe(
        'veevalidaion_messages.custom_regex'
      )
      expect(_rules.custom_regex('nope', [pattern, undefined], ctx())).toBe(
        'veevalidaion_messages.custom_regex'
      )
    })
    it('does not block the user when the configured pattern cannot compile', () => {
      expect(_rules.custom_regex('anything', ['[invalid', 'msg'], ctx())).toBe(true)
    })
    it('coerces non-string values before testing', () => {
      expect(_rules.custom_regex(123, ['^[0-9]+$', undefined], ctx())).toBe(true)
      expect(_rules.custom_regex(12.5, ['^[0-9]+$', 'nope'], ctx())).toBe('nope')
    })
    it('skips a value longer than the client checks at all', () => {
      const tooLong = 'a'.repeat(MAX_REGEX_TESTED_LENGTH + 1)
      expect(_rules.custom_regex(tooLong, ['^[0-9]+$', 'nope'], ctx())).toBe(true)
    })

    // A pattern stored before `safe_regex` existed still reaches end users. The first check
    // is survivable; repeating it on every keystroke is what makes the form unusable.
    it('stops re-checking a pattern that blew the time budget', () => {
      const evil = '^(a|a)*$'
      // The value must NOT match: a successful match takes the first path and never
      // backtracks, so only a failing one costs what this rule is guarding against.
      const subject = 'a'.repeat(24) + 'b'

      const firstStartedAt = Date.now()
      _rules.custom_regex(subject, [evil, 'nope'], ctx())
      // 2^24 paths — comfortably over the 50ms budget, which arms the breaker.
      expect(Date.now() - firstStartedAt).toBeGreaterThan(50)

      const secondStartedAt = Date.now()
      const second = _rules.custom_regex(subject, [evil, 'nope'], ctx())
      expect(Date.now() - secondStartedAt).toBeLessThan(10)
      expect(second).toBe(true)
    })
  })

  // ─── safe_regex (ACF_002) ───────────────────────────────
  describe('safe_regex rule', () => {
    it('passes for empty value', () => {
      expect(_rules.safe_regex('', [], ctx())).toBe(true)
      expect(_rules.safe_regex(undefined, [], ctx())).toBe(true)
    })
    it('rejects every shape that can backtrack catastrophically', () => {
      ;['^(a+)+$', '^((a+))+$', '^(a|a)*$', '^(a?){25}a*$'].forEach((pattern) => {
        expect(_rules.safe_regex(pattern, [], ctx()), pattern).toBe(
          'regex_pattern_performance_warning'
        )
      })
    })
    it('allows a legitimate pattern', () => {
      ;['^[A-Za-z0-9]+$', '^EMP-[0-9]{5}$', '^(\\d{3}-)*\\d{4}$'].forEach((pattern) => {
        expect(_rules.safe_regex(pattern, [], ctx()), pattern).toBe(true)
      })
    })
    it('leaves an uncompilable pattern to compilable_regex', () => {
      expect(_rules.safe_regex('[invalid', [], ctx())).toBe(true)
    })
  })

  // ─── compilable_regex (ACF_002) ─────────────────────────
  describe('compilable_regex rule', () => {
    it('passes for empty value', () => {
      expect(_rules.compilable_regex('', [], ctx())).toBe(true)
    })
    it('fails for invalid regex syntax', () => {
      expect(_rules.compilable_regex('[invalid', [], ctx())).not.toBe(true)
    })
    it('passes for a literal pattern without metacharacters, unlike valid_regex', () => {
      expect(_rules.compilable_regex('plaintext', [], ctx())).toBe(true)
      expect(_rules.valid_regex('plaintext', [], ctx())).not.toBe(true)
    })
    it('passes for every predefined pattern offered to admins', async () => {
      const { commonRegexPatterns } = await import('@data/regex-patterns')
      commonRegexPatterns.forEach((p) => {
        expect(_rules.compilable_regex(p.pattern, [], ctx())).toBe(true)
      })
    })
  })

  // ─── alpha ─────────────────────────────────────────────
  describe('alpha rule', () => {
    it('passes for empty', () => {
      expect(_rules.alpha('', [], ctx())).toBe(true)
    })
    it('passes for letters only', () => {
      expect(_rules.alpha('abcXYZ', [], ctx())).toBe(true)
    })
    it('fails for numbers', () => {
      expect(_rules.alpha('abc123', [], ctx())).not.toBe(true)
    })
  })

  // ─── alpha_num ─────────────────────────────────────────
  describe('alpha_num rule', () => {
    it('passes for empty', () => {
      expect(_rules.alpha_num('', [], ctx())).toBe(true)
    })
    it('passes for alphanumeric', () => {
      expect(_rules.alpha_num('abc123', [], ctx())).toBe(true)
    })
    it('fails for special characters', () => {
      expect(_rules.alpha_num('abc!', [], ctx())).not.toBe(true)
    })
  })

  // ─── required_if ───────────────────────────────────────
  describe('required_if rule', () => {
    it('passes when target condition not met', () => {
      expect(_rules.required_if('', ['type', 'special'], ctx('field', { type: 'normal' }))).toBe(
        true
      )
    })
    it('fails when target condition met and value empty', () => {
      expect(
        _rules.required_if('', ['type', 'special'], ctx('field', { type: 'special' }))
      ).not.toBe(true)
    })
    it('passes when target condition met and value provided', () => {
      expect(
        _rules.required_if('hello', ['type', 'special'], ctx('field', { type: 'special' }))
      ).toBe(true)
    })
  })

  // ─── nonzero ───────────────────────────────────────────
  describe('nonzero rule', () => {
    it('fails for zero', () => {
      expect(_rules.nonzero(0, [], ctx())).not.toBe(true)
    })
    it('passes for non-zero', () => {
      expect(_rules.nonzero(1, [], ctx())).toBe(true)
    })
    it('passes for null', () => {
      expect(_rules.nonzero(null, [], ctx())).toBe(true)
    })
  })

  // ─── nonzero_string ───────────────────────────────────
  describe('nonzero_string rule', () => {
    it('fails for 0', () => {
      expect(_rules.nonzero_string(0, [], ctx())).not.toBe(true)
    })
    it('fails for string "0"', () => {
      expect(_rules.nonzero_string('0', [], ctx())).not.toBe(true)
    })
    it('passes for non-zero', () => {
      expect(_rules.nonzero_string(5, [], ctx())).toBe(true)
    })
  })

  // ─── date_required ────────────────────────────────────
  describe('date_required rule', () => {
    it('fails for null', () => {
      expect(_rules.date_required(null, [], ctx())).not.toBe(true)
    })
    it('fails for undefined', () => {
      expect(_rules.date_required(undefined, [], ctx())).not.toBe(true)
    })
    it('fails for 0', () => {
      expect(_rules.date_required(0, [], ctx())).not.toBe(true)
    })
    it('fails for empty string', () => {
      expect(_rules.date_required('', [], ctx())).not.toBe(true)
    })
    it('passes for valid date timestamp', () => {
      expect(_rules.date_required(1700000000000, [], ctx())).toBe(true)
    })
  })

  // ─── short_text ────────────────────────────────────────
  describe('short_text rule', () => {
    it('passes for null', () => {
      expect(_rules.short_text(null, [100], ctx())).toBe(true)
    })
    it('passes for text within limit', () => {
      expect(_rules.short_text('hello', [100], ctx())).toBe(true)
    })
    it('fails for text exceeding limit', () => {
      expect(_rules.short_text('a'.repeat(101), [100], ctx())).not.toBe(true)
    })
    it('uses default limit of 100', () => {
      expect(_rules.short_text('a'.repeat(101), [], ctx())).not.toBe(true)
    })
  })

  // ─── subject ───────────────────────────────────────────
  describe('subject rule', () => {
    it('passes for null', () => {
      expect(_rules.subject(null, [], ctx())).toBe(true)
    })
    it('passes for text within 255', () => {
      expect(_rules.subject('a'.repeat(255), [], ctx())).toBe(true)
    })
    it('fails for text over 255', () => {
      expect(_rules.subject('a'.repeat(256), [], ctx())).not.toBe(true)
    })
  })

  // ─── ticket_subject ────────────────────────────────────
  describe('ticket_subject rule', () => {
    it('passes for null', () => {
      expect(_rules.ticket_subject(null)).toBe(true)
    })
    it('passes for text within 490', () => {
      expect(_rules.ticket_subject('a'.repeat(490))).toBe(true)
    })
    it('fails for text over 490', () => {
      expect(_rules.ticket_subject('a'.repeat(491), [], ctx('Subject'))).not.toBe(true)
    })
    it('names the field in its message', () => {
      expect(_rules.ticket_subject('a'.repeat(491), [], ctx('Subject'))).toBe(
        'Size of Subject must be less than 490.'
      )
    })
  })

  // ─── description ───────────────────────────────────────
  describe('description rule', () => {
    it('always passes', () => {
      expect(_rules.description()).toBe(true)
    })
  })

  // ─── min_date ──────────────────────────────────────────
  describe('min_date rule', () => {
    it('passes for null value', () => {
      expect(_rules.min_date(null, [100], ctx())).toBe(true)
    })
    it('passes for null date param', () => {
      expect(_rules.min_date(100, [null], ctx())).toBe(true)
    })
    it('passes when value >= date', () => {
      expect(_rules.min_date(200, [100], ctx())).toBe(true)
    })
    it('fails when value < date', () => {
      expect(_rules.min_date(50, [100], ctx())).not.toBe(true)
    })
  })

  // ─── max_date ──────────────────────────────────────────
  describe('max_date rule', () => {
    it('passes for null value', () => {
      expect(_rules.max_date(null, [100], ctx())).toBe(true)
    })
    it('passes for null date param', () => {
      expect(_rules.max_date(100, [null], ctx())).toBe(true)
    })
    it('passes when value <= date', () => {
      expect(_rules.max_date(100, [200], ctx())).toBe(true)
    })
    it('fails when value > date', () => {
      expect(_rules.max_date(300, [200], ctx())).not.toBe(true)
    })
  })

  // ─── future_date ───────────────────────────────────────
  describe('future_date rule', () => {
    it('passes for null', () => {
      expect(_rules.future_date(null, [undefined], ctx())).toBe(true)
    })
    it('passes when value equals originalValue', () => {
      expect(_rules.future_date(100, [100], ctx())).toBe(true)
    })
    it('passes for future date', () => {
      const future = Date.now() + 100000000
      expect(_rules.future_date(future, [undefined], ctx())).toBe(true)
    })
    it('fails for past date', () => {
      const past = Date.now() - 100000000
      expect(_rules.future_date(past, [undefined], ctx())).not.toBe(true)
    })
  })

  // ─── required_qualification ────────────────────────────
  describe('required_qualification rule', () => {
    it('fails when no groups', () => {
      expect(_rules.required_qualification({ groups: [] }, [], ctx())).not.toBe(true)
    })
    it('fails when groups is undefined', () => {
      expect(_rules.required_qualification({}, [], ctx())).not.toBe(true)
    })
    it('passes when groups has items', () => {
      expect(_rules.required_qualification({ groups: [{ id: 1 }] }, [], ctx())).toBe(true)
    })
  })

  // ─── validatePasswordWithPolicies ─────────────────────
  describe('validatePasswordWithPolicies', () => {
    it('returns true when no policies', () => {
      expect(validatePasswordWithPolicies('any', { policies: {} })).toBe(true)
    })
    it('returns true when policies is undefined', () => {
      expect(validatePasswordWithPolicies('any', { policies: undefined })).toBe(true)
    })

    // minLength
    it('fails minLength', () => {
      expect(validatePasswordWithPolicies('ab', { policies: { minLength: 5 } })).toBe(false)
    })
    it('passes minLength', () => {
      expect(validatePasswordWithPolicies('abcde', { policies: { minLength: 5 } })).toBe(true)
    })

    // minUpperCaseLength
    it('fails minUpperCaseLength', () => {
      expect(validatePasswordWithPolicies('abc', { policies: { minUpperCaseLength: 2 } })).toBe(
        false
      )
    })
    it('passes minUpperCaseLength', () => {
      expect(validatePasswordWithPolicies('ABcde', { policies: { minUpperCaseLength: 2 } })).toBe(
        true
      )
    })

    // minLowerCaseLength
    it('fails minLowerCaseLength', () => {
      expect(validatePasswordWithPolicies('ABC', { policies: { minLowerCaseLength: 2 } })).toBe(
        false
      )
    })
    it('passes minLowerCaseLength', () => {
      expect(validatePasswordWithPolicies('abC', { policies: { minLowerCaseLength: 2 } })).toBe(
        true
      )
    })

    // minNumericCharacterLength
    it('fails minNumericCharacterLength', () => {
      expect(
        validatePasswordWithPolicies('abc', { policies: { minNumericCharacterLength: 2 } })
      ).toBe(false)
    })
    it('passes minNumericCharacterLength', () => {
      expect(
        validatePasswordWithPolicies('a12b', { policies: { minNumericCharacterLength: 2 } })
      ).toBe(true)
    })

    // minSpecialCharacterLength
    it('fails minSpecialCharacterLength', () => {
      expect(
        validatePasswordWithPolicies('abc', { policies: { minSpecialCharacterLength: 1 } })
      ).toBe(false)
    })
    it('passes minSpecialCharacterLength', () => {
      expect(
        validatePasswordWithPolicies('a!@b', { policies: { minSpecialCharacterLength: 2 } })
      ).toBe(true)
    })

    // getInvalidPolicies mode
    it('returns array of invalid policies when getInvalidPolicies is true', () => {
      const result = validatePasswordWithPolicies('ab', {
        policies: { minLength: 5, minUpperCaseLength: 1 },
        getInvalidPolicies: true,
      })
      expect(Array.isArray(result)).toBe(true)
      expect(result).toContain('minLength')
      expect(result).toContain('minUpperCaseLength')
    })
    it('returns empty array when all policies pass and getInvalidPolicies is true', () => {
      const result = validatePasswordWithPolicies('ABCdef123!@', {
        policies: { minLength: 5, minUpperCaseLength: 2 },
        getInvalidPolicies: true,
      })
      expect(result).toEqual([])
    })

    // null value
    it('handles null value with minLength', () => {
      expect(validatePasswordWithPolicies(null, { policies: { minLength: 5 } })).toBe(false)
    })
  })

  // ─── password rule ─────────────────────────────────────
  describe('password rule', () => {
    it('passes when policies pass', () => {
      expect(_rules.password('ABcd12!@', [{ minLength: 5 }], ctx())).toBe(true)
    })
    it('fails when policies fail', () => {
      expect(_rules.password('ab', [{ minLength: 5 }], ctx())).not.toBe(true)
    })
  })

  // ─── max_value ─────────────────────────────────────────
  describe('max_value rule', () => {
    it('passes for undefined', () => {
      expect(_rules.max_value(undefined, [100], ctx())).toBe(true)
    })
    it('passes for 0', () => {
      expect(_rules.max_value(0, [100], ctx())).toBe(true)
    })
    it('passes when within limit', () => {
      expect(_rules.max_value(50, [100], ctx())).toBe(true)
    })
    it('fails when over limit', () => {
      expect(_rules.max_value(200, [100], ctx())).not.toBe(true)
    })
    it('uses default max of 2100000000', () => {
      expect(_rules.max_value(2100000001, [undefined], ctx())).not.toBe(true)
    })
    it('handles object value with value property', () => {
      expect(_rules.max_value({ value: 50 }, [100], ctx())).toBe(true)
    })
    it('handles maxLimit of 0', () => {
      expect(_rules.max_value(1, [0], ctx())).not.toBe(true)
    })
  })

  // ─── min_value ─────────────────────────────────────────
  describe('min_value rule', () => {
    it('passes for undefined', () => {
      expect(_rules.min_value(undefined, [10], ctx())).toBe(true)
    })
    it('passes for 0', () => {
      expect(_rules.min_value(0, [10], ctx())).toBe(true)
    })
    it('passes when within limit', () => {
      expect(_rules.min_value(20, [10], ctx())).toBe(true)
    })
    it('fails when below limit', () => {
      expect(_rules.min_value(5, [10], ctx())).not.toBe(true)
    })
    it('uses custom minLimitText in error message', () => {
      const result = _rules.min_value(1, [10, 'ten'], ctx())
      expect(result).not.toBe(true)
    })
    it('handles object value', () => {
      expect(_rules.min_value({ value: 20 }, [10], ctx())).toBe(true)
    })
  })

  // ─── array_min_length ─────────────────────────────────
  describe('array_min_length rule', () => {
    it('passes for null', () => {
      expect(_rules.array_min_length(null, [2], ctx())).toBe(true)
    })
    it('passes for non-array', () => {
      expect(_rules.array_min_length('string', [2], ctx())).toBe(true)
    })
    it('passes when length >= min', () => {
      expect(_rules.array_min_length([1, 2, 3], [2], ctx())).toBe(true)
    })
    it('fails when length < min', () => {
      expect(_rules.array_min_length([1], [2], ctx())).not.toBe(true)
    })
  })

  // ─── array_max_length ─────────────────────────────────
  describe('array_max_length rule', () => {
    it('passes for null', () => {
      expect(_rules.array_max_length(null, [2], ctx())).toBe(true)
    })
    it('passes when length <= max', () => {
      expect(_rules.array_max_length([1, 2], [2], ctx())).toBe(true)
    })
    it('fails when length > max', () => {
      expect(_rules.array_max_length([1, 2, 3], [2], ctx())).not.toBe(true)
    })
  })

  // ─── array_qual_length ────────────────────────────────
  describe('array_qual_length rule', () => {
    it('passes for null', () => {
      expect(_rules.array_qual_length(null, [2], ctx())).toBe(true)
    })
    it('passes when length equals target', () => {
      expect(_rules.array_qual_length([1, 2], [2], ctx())).toBe(true)
    })
    it('fails when length does not equal target', () => {
      expect(_rules.array_qual_length([1], [2], ctx())).not.toBe(true)
    })
  })

  // ─── contact_number ───────────────────────────────────
  describe('contact_number rule', () => {
    it('passes for empty', () => {
      expect(_rules.contact_number('', [], ctx())).toBe(true)
    })
    it('passes for valid phone', () => {
      expect(_rules.contact_number('+1 (555) 123-4567', [], ctx())).toBe(true)
    })
    it('fails for invalid phone', () => {
      expect(_rules.contact_number('abc', [], ctx())).not.toBe(true)
    })
  })

  // ─── alphanumeric ─────────────────────────────────────
  describe('alphanumeric rule', () => {
    it('passes for empty', () => {
      expect(_rules.alphanumeric('', [], ctx())).toBe(true)
    })
    it('passes for alphanumeric with underscore', () => {
      expect(_rules.alphanumeric('abc_123', [], ctx())).toBe(true)
    })
    it('fails for special chars', () => {
      expect(_rules.alphanumeric('abc!@#', [], ctx())).not.toBe(true)
    })
  })

  // ─── contract_number ──────────────────────────────────
  describe('contract_number rule', () => {
    it('passes for empty', () => {
      expect(_rules.contract_number('', [], ctx())).toBe(true)
    })
    it('passes for valid contract number', () => {
      expect(_rules.contract_number('CN-2024_001', [], ctx())).toBe(true)
    })
    it('fails for spaces', () => {
      expect(_rules.contract_number('CN 2024', [], ctx())).not.toBe(true)
    })
  })

  // ─── lower_case_with_numbers ──────────────────────────
  describe('lower_case_with_numbers rule', () => {
    it('passes for empty', () => {
      expect(_rules.lower_case_with_numbers('', [], ctx())).toBe(true)
    })
    it('passes for lowercase and numbers', () => {
      expect(_rules.lower_case_with_numbers('abc123', [], ctx())).toBe(true)
    })
    it('fails for uppercase', () => {
      expect(_rules.lower_case_with_numbers('ABC', [], ctx())).not.toBe(true)
    })
  })

  // ─── company_domain ───────────────────────────────────
  describe('company_domain rule', () => {
    it('passes for empty', () => {
      expect(_rules.company_domain('', [], ctx())).toBe(true)
    })
    it('passes for valid domain', () => {
      expect(_rules.company_domain('example.com', [], ctx())).toBe(true)
    })
    it('fails for consecutive dots', () => {
      expect(_rules.company_domain('example..com', [], ctx())).not.toBe(true)
    })
    it('fails for uppercase', () => {
      expect(_rules.company_domain('Example.com', [], ctx())).not.toBe(true)
    })
  })

  // ─── new_contact_number ───────────────────────────────
  describe('new_contact_number rule', () => {
    it('passes for empty', () => {
      expect(_rules.new_contact_number('', [], ctx())).toBe(true)
    })
    it('passes for valid phone with slashes', () => {
      expect(_rules.new_contact_number('+1 (555) 123-4567/890', [], ctx())).toBe(true)
    })
    it('fails for letters', () => {
      expect(_rules.new_contact_number('abc', [], ctx())).not.toBe(true)
    })
  })

  // ─── max_timestamp ────────────────────────────────────
  describe('max_timestamp rule', () => {
    it('passes for null', () => {
      expect(_rules.max_timestamp(null, [60], ctx())).toBe(true)
    })
    it('passes for 0', () => {
      expect(_rules.max_timestamp(0, [60], ctx())).toBe(true)
    })
    it('passes when within limit', () => {
      // 60 minutes = 3600000ms
      expect(_rules.max_timestamp(3000000, [60], ctx())).toBe(true)
    })
    it('fails when over limit', () => {
      expect(_rules.max_timestamp(9999999, [60], ctx())).not.toBe(true)
    })
  })

  // ─── min_timestamp ────────────────────────────────────
  describe('min_timestamp rule', () => {
    it('passes for null', () => {
      expect(_rules.min_timestamp(null, [60], ctx())).toBe(true)
    })
    it('passes for 0', () => {
      expect(_rules.min_timestamp(0, [60], ctx())).toBe(true)
    })
    it('passes when above limit', () => {
      expect(_rules.min_timestamp(9999999, [60], ctx())).toBe(true)
    })
    it('fails when below limit', () => {
      expect(_rules.min_timestamp(1000, [60], ctx())).not.toBe(true)
    })
  })

  // ─── port ─────────────────────────────────────────────
  describe('port rule', () => {
    it('passes for null', () => {
      expect(_rules.port(null, [], ctx())).toBe(true)
    })
    it('passes for 0', () => {
      expect(_rules.port(0, [], ctx())).toBe(true)
    })
    it('passes for valid port', () => {
      expect(_rules.port(8080, [], ctx())).toBe(true)
    })
    it('passes for max valid port', () => {
      expect(_rules.port(65535, [], ctx())).toBe(true)
    })
    it('fails for port > 65535', () => {
      expect(_rules.port(70000, [], ctx())).not.toBe(true)
    })
  })

  // ─── mac_address ──────────────────────────────────────
  describe('mac_address rule', () => {
    it('passes for empty', () => {
      expect(_rules.mac_address('', [], ctx())).toBe(true)
    })
    it('passes for valid MAC with colons', () => {
      expect(_rules.mac_address('AA:BB:CC:DD:EE:FF', [], ctx())).toBe(true)
    })
    it('passes for valid MAC with hyphens', () => {
      expect(_rules.mac_address('AA-BB-CC-DD-EE-FF', [], ctx())).toBe(true)
    })
    it('fails for invalid MAC', () => {
      expect(_rules.mac_address('not-a-mac', [], ctx())).not.toBe(true)
    })
  })

  // ─── ipV6 ─────────────────────────────────────────────
  describe('ipV6 rule', () => {
    it('passes for empty', () => {
      expect(_rules.ipV6('')).toBe(true)
    })
    it('passes for null', () => {
      expect(_rules.ipV6(null)).toBe(true)
    })
    it('passes for valid IPv6', () => {
      expect(_rules.ipV6('2001:0db8:85a3:0000:0000:8a2e:0370:7334')).toBe(true)
    })
    it('fails for invalid IPv6', () => {
      expect(_rules.ipV6('not-ipv6', [], ctx('IPv6 Address'))).not.toBe(true)
    })
    it('names the field in its message', () => {
      expect(_rules.ipV6('not-ipv6', [], ctx('IPv6 Address'))).toBe('IPv6 Address must be valid')
    })
  })

  // ─── system_oid ───────────────────────────────────────
  describe('system_oid rule', () => {
    it('passes for empty', () => {
      expect(_rules.system_oid('', [], ctx())).toBe(true)
    })
    it('passes for valid OID', () => {
      expect(_rules.system_oid('.1.3.6.1.2', [], ctx())).toBe(true)
    })
    it('fails for invalid OID', () => {
      expect(_rules.system_oid('1.3.6', [], ctx())).not.toBe(true)
    })
  })

  // ─── required_list_with_none ──────────────────────────
  describe('required_list_with_none rule', () => {
    it('fails for empty string', () => {
      expect(_rules.required_list_with_none('', [], ctx())).not.toBe(true)
    })
    it('fails for empty array', () => {
      expect(_rules.required_list_with_none([], [], ctx())).not.toBe(true)
    })
    it('passes for non-empty array', () => {
      expect(_rules.required_list_with_none([1], [], ctx())).toBe(true)
    })
  })

  // ─── required_collection ──────────────────────────────
  describe('required_collection rule', () => {
    it('fails for empty array', () => {
      expect(_rules.required_collection([], [], ctx())).not.toBe(true)
    })
    it('fails for items with empty values', () => {
      expect(_rules.required_collection([{ value: [] }, { value: '' }], [], ctx())).not.toBe(true)
    })
    it('passes for items with array values', () => {
      expect(_rules.required_collection([{ value: [1, 2] }], [], ctx())).toBe(true)
    })
    it('passes for items with string values', () => {
      expect(_rules.required_collection([{ value: 'hello' }], [], ctx())).toBe(true)
    })
  })

  // ─── none_value ───────────────────────────────────────
  describe('none_value rule', () => {
    it('fails for empty string', () => {
      expect(_rules.none_value('', [], ctx())).not.toBe(true)
    })
    it('fails for undefined', () => {
      expect(_rules.none_value(undefined, [], ctx())).not.toBe(true)
    })
    it('passes for zero', () => {
      expect(_rules.none_value(0, [], ctx())).toBe(true)
    })
    it('passes for a value', () => {
      expect(_rules.none_value('hello', [], ctx())).toBe(true)
    })
  })

  // ─── trim ─────────────────────────────────────────────
  describe('trim rule', () => {
    it('passes for empty', () => {
      expect(_rules.trim('', [], ctx())).toBe(true)
    })
    it('passes for trimmed text', () => {
      expect(_rules.trim('hello world', [], ctx())).toBe(true)
    })
    it('fails for leading space', () => {
      expect(_rules.trim(' hello', [], ctx())).not.toBe(true)
    })
    it('fails for trailing space', () => {
      expect(_rules.trim('hello ', [], ctx())).not.toBe(true)
    })
  })

  // ─── string_without_space ─────────────────────────────
  describe('string_without_space rule', () => {
    it('passes for empty', () => {
      expect(_rules.string_without_space('', [], ctx())).toBe(true)
    })
    it('passes for no spaces', () => {
      expect(_rules.string_without_space('hello', [], ctx())).toBe(true)
    })
    it('fails for spaces', () => {
      expect(_rules.string_without_space('hello world', [], ctx())).not.toBe(true)
    })
  })

  // ─── webhook_endpoint_url ─────────────────────────────
  describe('webhook_endpoint_url rule', () => {
    it('passes for valid endpoint', () => {
      expect(_rules.webhook_endpoint_url('my_endpoint', [], ctx())).toBe(true)
    })
    it('fails for invalid characters', () => {
      expect(_rules.webhook_endpoint_url('my/endpoint', [], ctx())).not.toBe(true)
    })
  })

  // ─── duration_days ────────────────────────────────────
  describe('duration_days rule', () => {
    it('passes for empty', () => {
      expect(_rules.duration_days('', [], ctx())).toBe(true)
    })
    it('passes for whole number', () => {
      expect(_rules.duration_days('5', [], ctx())).toBe(true)
    })
    it('passes for .25 decimal', () => {
      expect(_rules.duration_days('5.25', [], ctx())).toBe(true)
    })
    it('passes for .50 decimal', () => {
      expect(_rules.duration_days('5.50', [], ctx())).toBe(true)
    })
    it('passes for .75 decimal', () => {
      expect(_rules.duration_days('5.75', [], ctx())).toBe(true)
    })
    it('fails for invalid decimal', () => {
      expect(_rules.duration_days('5.33', [], ctx())).not.toBe(true)
    })
  })

  // ─── latitude ─────────────────────────────────────────
  describe('latitude rule', () => {
    it('passes for empty', () => {
      expect(_rules.latitude('', [], ctx())).toBe(true)
    })
    it('passes for valid latitude', () => {
      expect(_rules.latitude('45.123', [], ctx())).toBe(true)
    })
    it('passes for -90', () => {
      expect(_rules.latitude('-90', [], ctx())).toBe(true)
    })
    it('passes for 90', () => {
      expect(_rules.latitude('90', [], ctx())).toBe(true)
    })
    it('fails for > 90', () => {
      expect(_rules.latitude('91', [], ctx())).not.toBe(true)
    })
  })

  // ─── longitude ────────────────────────────────────────
  describe('longitude rule', () => {
    it('passes for empty', () => {
      expect(_rules.longitude('', [], ctx())).toBe(true)
    })
    it('passes for valid longitude', () => {
      expect(_rules.longitude('120.5', [], ctx())).toBe(true)
    })
    it('passes for 180', () => {
      expect(_rules.longitude('180', [], ctx())).toBe(true)
    })
    it('passes for -180', () => {
      expect(_rules.longitude('-180', [], ctx())).toBe(true)
    })
  })

  // ─── number_negative_value ────────────────────────────
  describe('number_negative_value rule', () => {
    it('passes for empty/falsy', () => {
      expect(_rules.number_negative_value('', [], ctx())).toBe(true)
    })
    it('passes for positive integer', () => {
      expect(_rules.number_negative_value('42', [], ctx())).toBe(true)
    })
    it('passes for negative integer', () => {
      expect(_rules.number_negative_value('-5', [], ctx())).toBe(true)
    })
    it('passes for zero', () => {
      expect(_rules.number_negative_value('0', [], ctx())).toBe(true)
    })
    it('fails for decimal', () => {
      expect(_rules.number_negative_value('1.5', [], ctx())).not.toBe(true)
    })
  })

  // ─── min_max_valid_input ──────────────────────────────
  describe('min_max_valid_input rule', () => {
    it('passes for empty', () => {
      expect(_rules.min_max_valid_input('', [], ctx())).toBe(true)
    })
    it('passes for digits', () => {
      expect(_rules.min_max_valid_input('123', [], ctx())).toBe(true)
    })
    it('fails for non-digits', () => {
      expect(_rules.min_max_valid_input('abc', [], ctx())).not.toBe(true)
    })
  })

  // ─── url (new) ────────────────────────────────────────
  describe('url rule', () => {
    it('passes for empty', () => {
      expect(_rules.url('', [], ctx())).toBe(true)
    })
    it('passes for valid URL', () => {
      expect(_rules.url('https://example.com', [], ctx())).toBe(true)
    })
    it('fails for invalid URL', () => {
      expect(_rules.url('not-a-url', [], ctx())).not.toBe(true)
    })
  })

  // ─── ip_or_domain ─────────────────────────────────────
  describe('ip_or_domain rule', () => {
    it('passes for empty', () => {
      expect(_rules.ip_or_domain('', [], ctx())).toBe(true)
    })
    it('passes for valid IP', () => {
      expect(_rules.ip_or_domain('192.168.1.1', [], ctx())).toBe(true)
    })
    it('passes for valid domain', () => {
      expect(_rules.ip_or_domain('example.com', [], ctx())).toBe(true)
    })
    it('fails for invalid input', () => {
      expect(_rules.ip_or_domain('not valid!', [], ctx())).not.toBe(true)
    })
  })

  // ─── ip ───────────────────────────────────────────────
  describe('ip rule', () => {
    it('passes for empty', () => {
      expect(_rules.ip('', [], ctx())).toBe(true)
    })
    it('passes for valid IP', () => {
      expect(_rules.ip('10.0.0.1', [], ctx())).toBe(true)
    })
    it('fails for domain', () => {
      expect(_rules.ip('example.com', [], ctx())).not.toBe(true)
    })
    it('fails for out of range', () => {
      expect(_rules.ip('999.999.999.999', [], ctx())).not.toBe(true)
    })
  })

  // ─── domain ───────────────────────────────────────────
  describe('domain rule', () => {
    it('passes for empty', () => {
      expect(_rules.domain('', [], ctx())).toBe(true)
    })
    it('passes for valid domain', () => {
      expect(_rules.domain('example.com', [], ctx())).toBe(true)
    })
    it('fails for spaces', () => {
      expect(_rules.domain('not valid', [], ctx())).not.toBe(true)
    })
  })

  // ─── ip_or_host ───────────────────────────────────────
  describe('ip_or_host rule', () => {
    it('passes for empty', () => {
      expect(_rules.ip_or_host('', [], ctx())).toBe(true)
    })
    it('passes for IP', () => {
      expect(_rules.ip_or_host('192.168.1.1', [], ctx())).toBe(true)
    })
    it('passes for domain', () => {
      expect(_rules.ip_or_host('example.com', [], ctx())).toBe(true)
    })
    it('passes for URL', () => {
      expect(_rules.ip_or_host('http://example.com', [], ctx())).toBe(true)
    })
    it('fails for invalid', () => {
      expect(_rules.ip_or_host('not valid!', [], ctx())).not.toBe(true)
    })
  })

  // ─── ip_range ─────────────────────────────────────────
  describe('ip_range rule', () => {
    it('passes for empty value', () => {
      expect(_rules.ip_range('', ['192.168.1.1'], ctx())).toBe(true)
    })
    it('passes for empty startRange', () => {
      expect(_rules.ip_range('192.168.1.10', [''], ctx())).toBe(true)
    })
    it('passes for valid IP range', () => {
      expect(_rules.ip_range('192.168.1.10', ['192.168.1.1'], ctx())).toBe(true)
    })
    it('fails for invalid end IP', () => {
      expect(_rules.ip_range('not-ip', ['192.168.1.1'], ctx())).not.toBe(true)
    })
    it('fails for invalid start IP', () => {
      expect(_rules.ip_range('192.168.1.10', ['not-ip'], ctx())).not.toBe(true)
    })
    it('fails when the end IP sorts before the start IP', () => {
      expect(_rules.ip_range('192.168.1.1', ['192.168.1.100'], ctx())).not.toBe(true)
      // '9' > '1' as a string, so a lexical compare would wrongly reject this
      expect(_rules.ip_range('192.168.10.1', ['192.168.9.200'], ctx())).toBe(true)
    })
    it('allows a range of exactly 255 IPs', () => {
      expect(_rules.ip_range('192.168.1.255', ['192.168.1.1'], ctx())).toBe(true)
    })
    it('fails when the range spans more than 255 IPs', () => {
      expect(_rules.ip_range('192.168.2.0', ['192.168.1.1'], ctx())).not.toBe(true)
      expect(_rules.ip_range('192.168.5.1', ['192.168.1.1'], ctx())).not.toBe(true)
    })
  })

  // ─── custom_field_url (ACF_001 §2.2) ──────────────────
  describe('custom_field_url rule', () => {
    it('passes for an empty value — mandatory-ness is the required rule’s job', () => {
      expect(_rules.custom_field_url('', [], ctx())).toBe(true)
      expect(_rules.custom_field_url(null, [], ctx())).toBe(true)
      expect(_rules.custom_field_url(undefined, [], ctx())).toBe(true)
    })
    it('passes for http and https URLs', () => {
      expect(_rules.custom_field_url('http://example.com', [], ctx())).toBe(true)
      expect(_rules.custom_field_url('https://example.com/path', [], ctx())).toBe(true)
    })
    it('passes for a scheme-less host, which the field stores as https://', () => {
      expect(_rules.custom_field_url('google.com', [], ctx())).toBe(true)
    })
    it('passes for an internal host with no public domain extension', () => {
      expect(_rules.custom_field_url('https://intranet', [], ctx())).toBe(true)
      expect(_rules.custom_field_url('intranet', [], ctx())).toBe(true)
    })
    it('passes for an IP, a port and a multi-segment path', () => {
      expect(_rules.custom_field_url('https://192.168.1.1', [], ctx())).toBe(true)
      expect(_rules.custom_field_url('localhost:8080', [], ctx())).toBe(true)
      expect(_rules.custom_field_url('github.com/org/repo', [], ctx())).toBe(true)
    })
    it('fails for a scheme with no host', () => {
      expect(_rules.custom_field_url('https://', [], ctx())).not.toBe(true)
    })
    it.each(['ftp://example.com', 'mailto:a@b.com', 'javascript:alert(1)', 'data:text/html,x'])(
      'fails for the unsupported scheme in %s',
      (value) => {
        expect(_rules.custom_field_url(value, [], ctx())).not.toBe(true)
      }
    )
    it('fails for something that cannot be a URL at all', () => {
      expect(_rules.custom_field_url('acme office', [], ctx())).not.toBe(true)
    })
    // Regression: the rule once dropped its ctx, so the shipped message rendered the
    // literal `{field}` instead of the field name.
    it('names the field in the failure message', () => {
      expect(_rules.custom_field_url('https://', [], ctx('Website'))).toBe(
        'Website must be a valid URL'
      )
      expect(_rules.custom_field_url('https://', [], ctx())).not.toContain('{field}')
    })
  })

  // ─── minDifferenceTime ────────────────────────────────
  describe('minDifferenceTime rule', () => {
    it('passes when no otherValue', () => {
      expect(_rules.minDifferenceTime('02:00 PM', [null, 30])).toBe(true)
    })
    it('passes when start >= end (wraps)', () => {
      expect(_rules.minDifferenceTime('01:00 AM', ['02:00 AM', 30])).toBe(true)
    })
    it('passes when difference > minDifference', () => {
      expect(_rules.minDifferenceTime('03:00 PM', ['01:00 PM', 30])).toBe(true)
    })
    it('passes when minDifference is 0', () => {
      expect(_rules.minDifferenceTime('01:30 PM', ['01:00 PM', 0])).toBe(true)
    })
  })

  // ─── unique_intervals ────────────────────────────────
  describe('unique_intervals rule', () => {
    it('passes when every interval differs', () => {
      expect(
        _rules.unique_intervals([
          { time: 3, unit: 'minutes' },
          { time: 10, unit: 'minutes' },
        ])
      ).toBe(true)
    })
    it('fails when the same interval is listed twice', () => {
      expect(
        _rules.unique_intervals([
          { time: 10, unit: 'minutes' },
          { time: 10, unit: 'minutes' },
        ])
      ).toBe('each_postpone_interval_must_be_different')
    })
    it('treats the same number in different units as different intervals', () => {
      expect(
        _rules.unique_intervals([
          { time: 1, unit: 'minutes' },
          { time: 1, unit: 'hours' },
        ])
      ).toBe(true)
    })
    it('ignores a half-filled row still being typed', () => {
      expect(_rules.unique_intervals([{ time: 3, unit: 'minutes' }, { time: null }])).toBe(true)
    })
  })

  describe('required_html', () => {
    it.each(['', '<p></p>', '<p> </p>', '<p>&nbsp;&nbsp;</p>', ' ', null, undefined])(
      'rejects blank rich content %j',
      (value) => {
        expect(_rules.required_html(value, [], ctx())).toBe('veevalidaion_messages.required')
      }
    )
    it.each(['<p>hello</p>', '<p><img src="a.png"></p>'])('accepts %j', (value) => {
      expect(_rules.required_html(value, [], ctx())).toBe(true)
    })
  })
})
