import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key, params) => params ? `${key}:${JSON.stringify(params)}` : key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

import { transformEscalationLevel, EscalationLevelOptions } from '@data/escalation-level'

describe('escalation-level.js', () => {
  describe('transformEscalationLevel', () => {
    it('returns escalation level text for level_1_violated', () => {
      const result = transformEscalationLevel('level_1_violated')
      expect(result).toContain('escalation_level_value')
      expect(result).toContain('"level":"1"')
    })

    it('returns escalation level text for level_2_violated', () => {
      const result = transformEscalationLevel('level_2_violated')
      expect(result).toContain('"level":"2"')
    })

    it('returns escalation level text for level_3_violated', () => {
      const result = transformEscalationLevel('level_3_violated')
      expect(result).toContain('"level":"3"')
    })

    it('returns escalation level text for level_4_violated', () => {
      const result = transformEscalationLevel('level_4_violated')
      expect(result).toContain('"level":"4"')
    })

    it('returns escalation level text for level_5_violated', () => {
      const result = transformEscalationLevel('level_5_violated')
      expect(result).toContain('"level":"5"')
    })

    it('returns not_violated for null/undefined', () => {
      expect(transformEscalationLevel(null)).toBe('not_violated')
      expect(transformEscalationLevel(undefined)).toBe('not_violated')
    })

    it('returns not_violated for empty string', () => {
      expect(transformEscalationLevel('')).toBe('not_violated')
    })

    it('returns not_violated for min_respond_level_1_violated (value is 0, falsy)', () => {
      expect(transformEscalationLevel('min_respond_level_1_violated')).toBe('not_violated')
    })

    it('returns not_violated for unknown level', () => {
      expect(transformEscalationLevel('unknown_level')).toBe('not_violated')
    })
  })

  describe('EscalationLevelOptions', () => {
    it('returns options for levels 1-5 (excludes level 0)', () => {
      const options = EscalationLevelOptions()
      expect(options).toHaveLength(5)
      expect(options[0].value).toBe('level_1_violated')
      expect(options[4].value).toBe('level_5_violated')
    })

    it('each option has text, value, and key', () => {
      const options = EscalationLevelOptions()
      for (const opt of options) {
        expect(opt.text).toBeDefined()
        expect(opt.value).toBeDefined()
        expect(opt.key).toBeDefined()
        expect(opt.key).toBe(opt.value)
      }
    })

    it('text contains escalation_level_value', () => {
      const options = EscalationLevelOptions()
      for (const opt of options) {
        expect(opt.text).toContain('escalation_level_value')
      }
    })

    it('does not include min_respond_level_1_violated', () => {
      const options = EscalationLevelOptions()
      expect(options.find((o) => o.value === 'min_respond_level_1_violated')).toBeUndefined()
    })
  })
})
