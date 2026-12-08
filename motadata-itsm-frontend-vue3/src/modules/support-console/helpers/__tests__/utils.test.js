import { describe, it, expect } from 'vitest'
import {
  getValidationRulesForDurationBefore,
  convertDurationBetweenUnits,
  DATA_ARCHIVING_MAX,
} from '../utils'

describe('support-console/helpers/utils', () => {
  describe('getValidationRulesForDurationBefore', () => {
    it('returns months range (1-24) when unit is months', () => {
      expect(getValidationRulesForDurationBefore('months')).toEqual({
        min_value: 1,
        max_value: 24,
      })
    })

    it('returns days range (1-720) when unit is days', () => {
      expect(getValidationRulesForDurationBefore('days')).toEqual({
        min_value: 1,
        max_value: 720,
      })
    })

    it('returns empty rules for unknown unit', () => {
      expect(getValidationRulesForDurationBefore('weeks')).toEqual({})
      expect(getValidationRulesForDurationBefore('hours')).toEqual({})
    })

    it('returns empty rules when unit is null/undefined', () => {
      expect(getValidationRulesForDurationBefore(null)).toEqual({})
      expect(getValidationRulesForDurationBefore(undefined)).toEqual({})
    })

    it('returns empty rules when unit is empty string', () => {
      expect(getValidationRulesForDurationBefore('')).toEqual({})
    })

    it('does not offer years on the default/legacy caps', () => {
      expect(getValidationRulesForDurationBefore('years')).toEqual({})
    })
  })

  describe('getValidationRulesForDurationBefore with DATA_ARCHIVING_MAX', () => {
    it('allows up to 120 months', () => {
      expect(getValidationRulesForDurationBefore('months', DATA_ARCHIVING_MAX)).toEqual({
        min_value: 1,
        max_value: 120,
      })
    })

    it('allows up to 3600 days', () => {
      expect(getValidationRulesForDurationBefore('days', DATA_ARCHIVING_MAX)).toEqual({
        min_value: 1,
        max_value: 3600,
      })
    })

    it('allows up to 10 years', () => {
      expect(getValidationRulesForDurationBefore('years', DATA_ARCHIVING_MAX)).toEqual({
        min_value: 1,
        max_value: 10,
      })
    })

    it('still returns empty rules for an unsupported unit', () => {
      expect(getValidationRulesForDurationBefore('hours', DATA_ARCHIVING_MAX)).toEqual({})
    })

    it('exposes the same physical ceiling for every unit', () => {
      expect(DATA_ARCHIVING_MAX.months * 30).toBe(3600)
      expect(DATA_ARCHIVING_MAX.years * 360).toBe(3600)
      expect(DATA_ARCHIVING_MAX.days).toBe(3600)
    })
  })

  describe('convertDurationBetweenUnits', () => {
    it('converts at the maximum without losing precision', () => {
      expect(convertDurationBetweenUnits(120, 'months', 'years')).toBe(10)
      expect(convertDurationBetweenUnits(3600, 'days', 'years')).toBe(10)
      expect(convertDurationBetweenUnits(10, 'years', 'months')).toBe(120)
      expect(convertDurationBetweenUnits(10, 'years', 'days')).toBe(3600)
    })

    it('clamps to at least 1 when the value rounds down to zero', () => {
      expect(convertDurationBetweenUnits(1, 'days', 'months')).toBe(1)
      expect(convertDurationBetweenUnits(1, 'months', 'years')).toBe(1)
    })

    it("clamps to the target unit's maximum", () => {
      expect(convertDurationBetweenUnits(11, 'years', 'months')).toBe(120)
      expect(convertDurationBetweenUnits(200, 'months', 'days')).toBe(3600)
    })

    it('leaves empty or non-numeric values untouched', () => {
      expect(convertDurationBetweenUnits(0, 'months', 'years')).toBe(0)
      expect(convertDurationBetweenUnits(undefined, 'months', 'years')).toBe(undefined)
      expect(convertDurationBetweenUnits(null, 'months', 'years')).toBe(null)
      expect(convertDurationBetweenUnits('abc', 'months', 'years')).toBe('abc')
    })

    it('leaves the value untouched for unknown units', () => {
      expect(convertDurationBetweenUnits(5, 'hours', 'years')).toBe(5)
      expect(convertDurationBetweenUnits(5, 'months', 'weeks')).toBe(5)
    })

    it('honours a custom cap map', () => {
      expect(convertDurationBetweenUnits(60, 'months', 'months', { months: 24 })).toBe(24)
    })
  })
})
