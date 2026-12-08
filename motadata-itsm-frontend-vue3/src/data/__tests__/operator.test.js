import { describe, it, expect } from 'vitest'

import {
  availableOperators,
  transformOperator,
  transformOperatorForServer,
  unaryOperators,
  currentDateSupportedOperators,
  durationOperators,
  betweenOperators,
  onlyDaysdurationOperators,
  fieldValueOperators,
} from '@data/operator'

describe('operator.js', () => {
  describe('availableOperators', () => {
    it('maps operator keys to server values', () => {
      expect(availableOperators.less_than).toBe('lessthan')
      expect(availableOperators.equal).toBe('equal')
      expect(availableOperators.in).toBe('in')
      expect(availableOperators.is_null).toBe('is_null')
    })
  })

  describe('transformOperator', () => {
    it('converts server value to client key', () => {
      expect(transformOperator('lessthan')).toBe('less_than')
      expect(transformOperator('equal')).toBe('equal')
      expect(transformOperator('in')).toBe('in')
    })

    it('throws for unknown operator', () => {
      expect(() => transformOperator('unknown')).toThrow('unknown Operator not found')
    })
  })

  describe('transformOperatorForServer', () => {
    it('converts client key to server value', () => {
      expect(transformOperatorForServer('less_than')).toBe('lessthan')
      expect(transformOperatorForServer('equal')).toBe('equal')
      expect(transformOperatorForServer('in')).toBe('in')
    })

    it('throws for unknown operator', () => {
      expect(() => transformOperatorForServer('unknown')).toThrow('unknown Operator not found')
    })
  })

  describe('operator lists', () => {
    it('unaryOperators contains expected values', () => {
      expect(unaryOperators).toContain('is_blank')
      expect(unaryOperators).toContain('is_not_null')
      expect(unaryOperators).toHaveLength(6)
    })

    it('currentDateSupportedOperators contains expected values', () => {
      expect(currentDateSupportedOperators).toEqual(['equal', 'greater_than', 'less_than'])
    })

    it('durationOperators contains expected values', () => {
      expect(durationOperators).toContain('before')
      expect(durationOperators).toContain('after')
      expect(durationOperators).toHaveLength(8)
    })

    it('betweenOperators contains expected values', () => {
      expect(betweenOperators).toEqual(['between', 'between_next', 'between_last'])
    })

    it('onlyDaysdurationOperators contains expected values', () => {
      expect(onlyDaysdurationOperators).toEqual(['exactly_next', 'exactly_last'])
    })

    it('fieldValueOperators contains expected values', () => {
      expect(fieldValueOperators).toEqual(['same_as', 'not_same_as'])
    })
  })
})
