import { describe, it, expect } from 'vitest'
import { getValidationRulesForEstimatedTime } from '../utils'

describe('task/utils', () => {
  describe('getValidationRulesForEstimatedTime', () => {
    it('returns correct rules for minutes', () => {
      const rules = getValidationRulesForEstimatedTime('minutes')
      expect(rules).toEqual({ min_value: 15, max_value: 525600 })
    })

    it('returns correct rules for hours', () => {
      const rules = getValidationRulesForEstimatedTime('hours')
      expect(rules).toEqual({ min_value: 1, max_value: 24 })
    })

    it('returns correct rules for days', () => {
      const rules = getValidationRulesForEstimatedTime('days')
      expect(rules).toEqual({ min_value: 1, max_value: 365 })
    })

    it('returns correct rules for months', () => {
      const rules = getValidationRulesForEstimatedTime('months')
      expect(rules).toEqual({ min_value: 1, max_value: 12 })
    })

    it('returns empty object for unknown unit', () => {
      expect(getValidationRulesForEstimatedTime('weeks')).toEqual({})
      expect(getValidationRulesForEstimatedTime(undefined)).toEqual({})
      expect(getValidationRulesForEstimatedTime('')).toEqual({})
    })
  })
})
