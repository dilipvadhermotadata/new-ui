import { describe, it, expect, vi } from 'vitest'

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))

import {
  getValidationRulesForResponseTime,
  getValidationRulesForEscalationTime,
  getValidationRulesForIntervalTime,
  getValidationRulesForLoggingRange,
  availableModules,
} from '../utils'

describe('getValidationRulesForResponseTime', () => {
  it('returns correct rules for minutes', () => {
    expect(getValidationRulesForResponseTime('minutes')).toEqual({
      min_value: 5,
      max_value: 525600,
    })
  })
  it('returns correct rules for hours', () => {
    expect(getValidationRulesForResponseTime('hours')).toEqual({ min_value: 1, max_value: 8760 })
  })
  it('returns correct rules for days', () => {
    expect(getValidationRulesForResponseTime('days')).toEqual({ min_value: 1, max_value: 365 })
  })
  it('returns correct rules for months', () => {
    expect(getValidationRulesForResponseTime('months')).toEqual({ min_value: 1, max_value: 12 })
  })
  it('returns empty object for unknown unit', () => {
    expect(getValidationRulesForResponseTime('unknown')).toEqual({})
  })
  it('returns empty object when no unit is provided', () => {
    expect(getValidationRulesForResponseTime(undefined)).toEqual({})
  })
})

describe('getValidationRulesForEscalationTime', () => {
  it('returns correct rules for minutes', () => {
    expect(getValidationRulesForEscalationTime('minutes')).toEqual({
      min_value: 5,
      max_value: 43200,
    })
  })
  it('returns correct rules for hours', () => {
    expect(getValidationRulesForEscalationTime('hours')).toEqual({ min_value: 1, max_value: 720 })
  })
  it('returns correct rules for days', () => {
    expect(getValidationRulesForEscalationTime('days')).toEqual({ min_value: 1, max_value: 30 })
  })
  it('returns correct rules for percentage', () => {
    expect(getValidationRulesForEscalationTime('percentage')).toEqual({
      min_value: 1,
      max_value: 100,
    })
  })
  it('returns empty object for unknown unit', () => {
    expect(getValidationRulesForEscalationTime('weeks')).toEqual({})
  })
  it('returns empty object when no unit is provided', () => {
    expect(getValidationRulesForEscalationTime(undefined)).toEqual({})
  })
})

describe('getValidationRulesForIntervalTime', () => {
  it('returns correct rules for minutes', () => {
    expect(getValidationRulesForIntervalTime('minutes')).toEqual({
      min_value: 10,
      max_value: 14400,
    })
  })
  it('returns correct rules for hours', () => {
    expect(getValidationRulesForIntervalTime('hours')).toEqual({ min_value: 1, max_value: 240 })
  })
  it('returns correct rules for days', () => {
    expect(getValidationRulesForIntervalTime('days')).toEqual({ min_value: 1, max_value: 10 })
  })
  it('returns empty object for unknown unit', () => {
    expect(getValidationRulesForIntervalTime('months')).toEqual({})
  })
  it('returns empty object when no unit is provided', () => {
    expect(getValidationRulesForIntervalTime(undefined)).toEqual({})
  })
})

describe('getValidationRulesForLoggingRange', () => {
  it('returns correct rules for km', () => {
    expect(getValidationRulesForLoggingRange('km')).toEqual({ min_value: 0.1, max_value: 100 })
  })
  it('returns correct rules for miles', () => {
    expect(getValidationRulesForLoggingRange('miles')).toEqual({ min_value: 0.1, max_value: 100 })
  })
  it('returns empty object for unknown unit', () => {
    expect(getValidationRulesForLoggingRange('meters')).toEqual({})
  })
  it('returns empty object when no unit is provided', () => {
    expect(getValidationRulesForLoggingRange(undefined)).toEqual({})
  })
})

describe('availableModules', () => {
  it('contains request, problem, change, and release', () => {
    expect(availableModules).toEqual(['request', 'problem', 'change', 'release'])
  })
  it('has exactly 4 modules', () => {
    expect(availableModules).toHaveLength(4)
  })
})
