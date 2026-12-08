import { describe, it, expect } from 'vitest'
import { importCsvStatusOptions } from '../helpers/option-map'

describe('option-map', () => {
  describe('importCsvStatusOptions', () => {
    it('is a function that returns an array', () => {
      const result = importCsvStatusOptions()
      expect(Array.isArray(result)).toBe(true)
    })

    it('returns exactly 5 status options', () => {
      const result = importCsvStatusOptions()
      expect(result).toHaveLength(5)
    })

    it('contains pending status', () => {
      const result = importCsvStatusOptions()
      expect(result).toContainEqual({ text: 'Pending', key: 'pending' })
    })

    it('contains in_progress status', () => {
      const result = importCsvStatusOptions()
      expect(result).toContainEqual({ text: 'In Progress', key: 'in_progress' })
    })

    it('contains success status', () => {
      const result = importCsvStatusOptions()
      expect(result).toContainEqual({ text: 'Success', key: 'success' })
    })

    it('contains partially_processed status', () => {
      const result = importCsvStatusOptions()
      expect(result).toContainEqual({ text: 'Partially Processed', key: 'partially_processed' })
    })

    it('contains failed status', () => {
      const result = importCsvStatusOptions()
      expect(result).toContainEqual({ text: 'Failed', key: 'failed' })
    })

    it('each option has text and key properties', () => {
      const result = importCsvStatusOptions()
      result.forEach((option) => {
        expect(option).toHaveProperty('text')
        expect(option).toHaveProperty('key')
        expect(typeof option.text).toBe('string')
        expect(typeof option.key).toBe('string')
      })
    })

    it('all keys are unique', () => {
      const result = importCsvStatusOptions()
      const keys = result.map((o) => o.key)
      expect(new Set(keys).size).toBe(keys.length)
    })

    it('returns a new array each time (not shared reference)', () => {
      const a = importCsvStatusOptions()
      const b = importCsvStatusOptions()
      expect(a).not.toBe(b)
      expect(a).toEqual(b)
    })
  })
})
