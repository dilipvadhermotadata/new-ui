import { describe, it, expect } from 'vitest'
import { getDiff, isOverDue } from '@utils/due-by'

describe('due-by utilities', () => {
  describe('getDiff', () => {
    it('returns 0 when value is 0', () => {
      expect(getDiff(0)).toBe(0)
    })

    it('returns negative diff for past timestamps', () => {
      // A timestamp far in the past (year 2000)
      const pastTimestamp = 946684800000 // Jan 1, 2000 in ms
      const diff = getDiff(pastTimestamp)
      expect(diff).toBeLessThan(0)
    })

    it('returns positive diff for future timestamps', () => {
      // A timestamp far in the future
      const futureTimestamp = Date.now() + 365 * 24 * 60 * 60 * 1000 // 1 year from now
      const diff = getDiff(futureTimestamp)
      expect(diff).toBeGreaterThan(0)
    })

    it('supports different units', () => {
      const futureTimestamp = Date.now() + 48 * 60 * 60 * 1000 // 48 hours from now
      const diffHours = getDiff(futureTimestamp, 'hour')
      expect(diffHours).toBeGreaterThan(0)
    })

    it('defaults to millisecond unit', () => {
      const futureTimestamp = Date.now() + 60000
      const diff = getDiff(futureTimestamp)
      // Should be a large number (milliseconds)
      expect(Math.abs(diff)).toBeGreaterThan(0)
    })
  })

  describe('isOverDue', () => {
    it('returns false for falsy values', () => {
      expect(isOverDue(null)).toBe(false)
      expect(isOverDue(undefined)).toBe(false)
      expect(isOverDue(0)).toBe(false)
      expect(isOverDue('')).toBe(false)
    })

    it('returns true for past positive timestamps', () => {
      // A timestamp in the past (year 2020)
      const pastTimestamp = 1577836800000 // Jan 1, 2020 in ms
      expect(isOverDue(pastTimestamp)).toBe(true)
    })

    it('returns false for future timestamps', () => {
      const futureTimestamp = Date.now() + 365 * 24 * 60 * 60 * 1000
      expect(isOverDue(futureTimestamp)).toBe(false)
    })

    it('returns false for negative values', () => {
      expect(isOverDue(-1000)).toBe(false)
    })
  })
})
