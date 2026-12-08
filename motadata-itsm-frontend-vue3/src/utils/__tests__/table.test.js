import { describe, it, expect } from 'vitest'
import { calculateTableHeight } from '@utils/table'

describe('table utilities', () => {
  describe('calculateTableHeight', () => {
    it('returns initHeight when length is 0', () => {
      expect(calculateTableHeight(0)).toBe(80)
    })

    it('returns initHeight when length is null', () => {
      expect(calculateTableHeight(null)).toBe(80)
    })

    it('returns initHeight when length is undefined', () => {
      expect(calculateTableHeight(undefined)).toBe(80)
    })

    it('calculates height for small row count (<=7)', () => {
      // 5 rows: 5*43+50 = 265
      expect(calculateTableHeight(5)).toBe(265)
    })

    it('returns minimum 150 for very small row count', () => {
      // 1 row: 1*43+50 = 93 < 150, so returns 150
      expect(calculateTableHeight(1)).toBe(150)
    })

    it('returns minimum 150 for 2 rows', () => {
      // 2 rows: 2*43+50 = 136 < 150, so returns 150
      expect(calculateTableHeight(2)).toBe(150)
    })

    it('calculates correctly for 3 rows', () => {
      // 3 rows: 3*43+50 = 179 > 150
      expect(calculateTableHeight(3)).toBe(179)
    })

    it('returns defaultHeight for more than 7 rows', () => {
      expect(calculateTableHeight(10)).toBe(350)
    })

    it('uses custom defaultHeight', () => {
      expect(calculateTableHeight(10, 500)).toBe(500)
    })

    it('uses custom initHeight', () => {
      expect(calculateTableHeight(0, 350, 100)).toBe(100)
    })

    it('handles exactly 7 rows', () => {
      // 7 rows: 7*43+50 = 351 > 150
      expect(calculateTableHeight(7)).toBe(351)
    })

    it('handles 8 rows (boundary)', () => {
      expect(calculateTableHeight(8)).toBe(350)
    })
  })
})
