import { describe, it, expect } from 'vitest'
import { generateId, generateNumberId } from '@utils/id'

describe('id utilities', () => {
  describe('generateId', () => {
    it('returns a string', () => {
      expect(typeof generateId()).toBe('string')
    })

    it('returns UUID v4 format', () => {
      const id = generateId()
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      expect(id).toMatch(uuidRegex)
    })

    it('generates unique IDs on each call', () => {
      const ids = new Set(Array.from({ length: 100 }, () => generateId()))
      expect(ids.size).toBe(100)
    })
  })

  describe('generateNumberId', () => {
    it('returns a number', () => {
      expect(typeof generateNumberId()).toBe('number')
    })

    it('returns a non-negative integer', () => {
      const id = generateNumberId()
      expect(id).toBeGreaterThanOrEqual(0)
      expect(Number.isInteger(id)).toBe(true)
    })

    it('returns a number within expected range', () => {
      for (let i = 0; i < 50; i++) {
        const id = generateNumberId()
        expect(id).toBeGreaterThanOrEqual(0)
        expect(id).toBeLessThanOrEqual(999999)
      }
    })
  })
})
