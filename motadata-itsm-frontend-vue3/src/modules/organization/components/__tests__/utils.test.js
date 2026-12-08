import { describe, it, expect } from 'vitest'
import {
  getValidationRulesForSessionTimeOutUnit,
  getValidationRulesForSessionIdleTimeOutUnit,
  getValidationRulesForReminderInterval,
  getValidationRulesForDuration,
  getValidationRulesForattachmentURLExpiryTimeInterval,
} from '../utils'

describe('organization/components/utils', () => {
  describe.each([
    ['getValidationRulesForSessionTimeOutUnit', getValidationRulesForSessionTimeOutUnit, 180],
    [
      'getValidationRulesForSessionIdleTimeOutUnit',
      getValidationRulesForSessionIdleTimeOutUnit,
      15,
    ],
  ])('%s', (_name, fn, maxDays) => {
    it('returns 1-maxDays range for days', () => {
      expect(fn('days')).toEqual({ min_value: 1, max_value: maxDays })
    })
    it('returns 1 to maxDays-in-hours range for hours', () => {
      expect(fn('hours')).toEqual({ min_value: 1, max_value: maxDays * 24 })
    })
    it('returns 10 to maxDays-in-minutes range for minutes', () => {
      expect(fn('minutes')).toEqual({ min_value: 10, max_value: maxDays * 24 * 60 })
    })
    it('returns empty object for unknown unit', () => {
      expect(fn('seconds')).toEqual({})
    })
  })

  describe('getValidationRulesForReminderInterval', () => {
    it('returns 1-23 range for hours', () => {
      expect(getValidationRulesForReminderInterval('hours')).toEqual({
        min_value: 1,
        max_value: 23,
      })
    })
    it('returns 1-365 range for days', () => {
      expect(getValidationRulesForReminderInterval('days')).toEqual({
        min_value: 1,
        max_value: 365,
      })
    })
    it('returns empty object for unknown unit', () => {
      expect(getValidationRulesForReminderInterval('minutes')).toEqual({})
    })
  })

  describe('getValidationRulesForDuration', () => {
    it('returns correct range for minutes', () => {
      expect(getValidationRulesForDuration('minutes')).toEqual({ min_value: 1, max_value: 525600 })
    })
    it('returns correct range for hours', () => {
      expect(getValidationRulesForDuration('hours')).toEqual({ min_value: 1, max_value: 8760 })
    })
    it('returns correct range for days', () => {
      expect(getValidationRulesForDuration('days')).toEqual({ min_value: 1, max_value: 365 })
    })
    it('returns correct range for months', () => {
      expect(getValidationRulesForDuration('months')).toEqual({ min_value: 1, max_value: 12 })
    })
    it('returns empty object for unknown unit', () => {
      expect(getValidationRulesForDuration('years')).toEqual({})
    })
  })

  describe('getValidationRulesForattachmentURLExpiryTimeInterval', () => {
    it('returns 1-30 range for days', () => {
      expect(getValidationRulesForattachmentURLExpiryTimeInterval('days')).toEqual({
        min_value: 1,
        max_value: 30,
      })
    })
    it('returns 1-12 range for months', () => {
      expect(getValidationRulesForattachmentURLExpiryTimeInterval('months')).toEqual({
        min_value: 1,
        max_value: 12,
      })
    })
    it('returns empty object for unknown unit', () => {
      expect(getValidationRulesForattachmentURLExpiryTimeInterval('hours')).toEqual({})
    })
  })
})
