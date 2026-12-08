import { describe, it, expect } from 'vitest'
import { getChangedProperties, getValueExistProperties } from '@utils/object-difference'

describe('object-difference utilities', () => {
  describe('getChangedProperties', () => {
    it('returns empty when source and destination match', () => {
      const source = { a: 1, b: 'hello' }
      const destination = { a: 1, b: 'hello' }
      const result = getChangedProperties(source, destination)
      expect(result).toEqual({})
    })

    it('returns changed primitive values', () => {
      const source = { name: 'old', age: 25 }
      const destination = { name: 'new', age: 25 }
      const result = getChangedProperties(source, destination)
      expect(result).toEqual({ name: 'new' })
    })

    it('returns multiple changed properties', () => {
      const source = { a: 1, b: 2, c: 3 }
      const destination = { a: 10, b: 20, c: 3 }
      const result = getChangedProperties(source, destination)
      expect(result).toEqual({ a: 10, b: 20 })
    })

    it('keeps properties not in source', () => {
      const source = { a: 1 }
      const destination = { a: 1, b: 2 }
      const result = getChangedProperties(source, destination)
      expect(result).toEqual({ b: 2 })
    })

    it('removes matching arrays (deep equal)', () => {
      const source = { tags: [1, 2, 3] }
      const destination = { tags: [1, 2, 3] }
      const result = getChangedProperties(source, destination)
      expect(result).toEqual({})
    })

    it('keeps changed arrays', () => {
      const source = { tags: [1, 2] }
      const destination = { tags: [1, 2, 3] }
      const result = getChangedProperties(source, destination)
      expect(result).toHaveProperty('tags')
      expect(result.tags).toEqual([1, 2, 3])
    })

    it('removes matching objects (deep equal)', () => {
      const source = { config: { x: 1, y: 2 } }
      const destination = { config: { x: 1, y: 2 } }
      const result = getChangedProperties(source, destination)
      expect(result).toEqual({})
    })
  })

  describe('getValueExistProperties', () => {
    it('keeps non-empty strings', () => {
      const data = { name: 'test', empty: '' }
      const result = getValueExistProperties(data)
      expect(result).toEqual({ name: 'test' })
    })

    it('keeps non-zero numbers', () => {
      const data = { count: 5, zero: 0 }
      const result = getValueExistProperties(data)
      expect(result).toEqual({ count: 5 })
    })

    it('keeps non-empty arrays', () => {
      const data = { items: [1, 2], empty: [] }
      const result = getValueExistProperties(data)
      expect(result).toEqual({ items: [1, 2] })
    })

    it('returns empty object for all-empty values', () => {
      const data = { a: '', b: 0, c: [] }
      const result = getValueExistProperties(data)
      expect(result).toEqual({})
    })

    it('returns empty object for empty input', () => {
      const result = getValueExistProperties({})
      expect(result).toEqual({})
    })

    it('handles mixed value types', () => {
      const data = { name: 'test', count: 3, tags: ['a'], empty: '', zero: 0, noItems: [] }
      const result = getValueExistProperties(data)
      expect(result).toEqual({ name: 'test', count: 3, tags: ['a'] })
    })
  })
})
