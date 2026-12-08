import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key, params) => params ? `${key}:${JSON.stringify(params)}` : key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

import { transformResponseEscalationLevel, ResponseEscalationLevelOptions } from '@data/response-escalation-level'

describe('response-escalation-level.js', () => {
  describe('transformResponseEscalationLevel', () => {
    it('returns escalation level text for level_1_violated', () => {
      const result = transformResponseEscalationLevel('level_1_violated')
      expect(result).toContain('escalation_level_value')
      expect(result).toContain('"level":"1"')
    })

    it('returns escalation level text for level_2_violated', () => {
      const result = transformResponseEscalationLevel('level_2_violated')
      expect(result).toContain('"level":"2"')
    })

    it('returns escalation level text for level_3_violated', () => {
      expect(transformResponseEscalationLevel('level_3_violated')).toContain('"level":"3"')
    })

    it('returns escalation level text for level_4_violated', () => {
      expect(transformResponseEscalationLevel('level_4_violated')).toContain('"level":"4"')
    })

    it('returns escalation level text for level_5_violated', () => {
      expect(transformResponseEscalationLevel('level_5_violated')).toContain('"level":"5"')
    })

    it('returns not_violated for null/undefined', () => {
      expect(transformResponseEscalationLevel(null)).toBe('not_violated')
      expect(transformResponseEscalationLevel(undefined)).toBe('not_violated')
    })

    it('returns not_violated for empty string', () => {
      expect(transformResponseEscalationLevel('')).toBe('not_violated')
    })

    it('returns not_violated for min_respond_level_1_violated (value is 0, falsy)', () => {
      expect(transformResponseEscalationLevel('min_respond_level_1_violated')).toBe('not_violated')
    })

    it('returns not_violated for unknown level', () => {
      expect(transformResponseEscalationLevel('some_random_level')).toBe('not_violated')
    })
  })

  describe('ResponseEscalationLevelOptions', () => {
    it('returns 5 options (excludes level 0)', () => {
      const options = ResponseEscalationLevelOptions()
      expect(options).toHaveLength(5)
      expect(options.every((o) => o.text && o.value && o.key)).toBe(true)
    })

    it('options are level_1 through level_5', () => {
      const options = ResponseEscalationLevelOptions()
      expect(options[0].value).toBe('level_1_violated')
      expect(options[1].value).toBe('level_2_violated')
      expect(options[2].value).toBe('level_3_violated')
      expect(options[3].value).toBe('level_4_violated')
      expect(options[4].value).toBe('level_5_violated')
    })

    it('each option key matches value', () => {
      const options = ResponseEscalationLevelOptions()
      for (const opt of options) {
        expect(opt.key).toBe(opt.value)
      }
    })

    it('text contains escalation_level_value', () => {
      const options = ResponseEscalationLevelOptions()
      for (const opt of options) {
        expect(opt.text).toContain('escalation_level_value')
      }
    })

    it('does not include min_respond_level_1_violated', () => {
      const options = ResponseEscalationLevelOptions()
      expect(options.find((o) => o.value === 'min_respond_level_1_violated')).toBeUndefined()
    })
  })
})
