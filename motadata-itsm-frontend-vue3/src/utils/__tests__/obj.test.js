import { describe, it, expect } from 'vitest'
import { getObjectDifference } from '@utils/obj'

describe('obj utilities', () => {
  describe('getObjectDifference', () => {
    it('returns empty object when objects are identical', () => {
      const obj = { a: 1, b: 2 }
      const result = getObjectDifference(obj, { ...obj })
      expect(result).toEqual({})
    })

    it('returns changed properties from first object', () => {
      const base = { a: 1, b: 2, c: 3 }
      const updated = { a: 1, b: 5, c: 3 }
      // Returns properties from first arg (updated) that differ from second arg (base)
      const result = getObjectDifference(updated, base)
      expect(result).toEqual({ b: 5 })
    })

    it('returns properties only in first object', () => {
      const updated = { a: 1, b: 2 }
      const base = { a: 1 }
      const result = getObjectDifference(updated, base)
      expect(result).toHaveProperty('b', 2)
    })

    it('handles nested objects', () => {
      const base = { a: { x: 1 }, b: 2 }
      const updated = { a: { x: 2 }, b: 2 }
      const result = getObjectDifference(base, updated)
      expect(result).toHaveProperty('a')
    })

    it('handles empty objects', () => {
      const result = getObjectDifference({}, {})
      expect(result).toEqual({})
    })

    it('handles arrays in properties', () => {
      const base = { items: [1, 2, 3] }
      const updated = { items: [1, 2, 3] }
      const result = getObjectDifference(base, updated)
      expect(result).toEqual({})
    })

    it('detects array changes', () => {
      const base = { items: [1, 2] }
      const updated = { items: [1, 2, 3] }
      const result = getObjectDifference(base, updated)
      expect(result).toHaveProperty('items')
    })
  })
})
