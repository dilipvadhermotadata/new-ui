import { describe, it, expect } from 'vitest'
import { getValidationRulesForIntervalTime } from '../utils'

describe('schedule/utils – getValidationRulesForIntervalTime', () => {
  it('returns min_value 1 and max_value 23 for hours', () => {
    expect(getValidationRulesForIntervalTime('hours')).toEqual({
      min_value: 1,
      max_value: 23,
    })
  })

  it('returns min_value 1 and max_value 365 for days', () => {
    expect(getValidationRulesForIntervalTime('days')).toEqual({
      min_value: 1,
      max_value: 365,
    })
  })

  it('returns empty object for unknown unit', () => {
    expect(getValidationRulesForIntervalTime('weeks')).toEqual({})
  })

  it('returns empty object for undefined', () => {
    expect(getValidationRulesForIntervalTime(undefined)).toEqual({})
  })
})
