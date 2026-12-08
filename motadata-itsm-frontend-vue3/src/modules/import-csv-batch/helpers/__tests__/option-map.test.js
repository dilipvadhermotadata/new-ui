import { describe, it, expect } from 'vitest'
import { importCsvStatusOptions } from '../option-map'

describe('importCsvStatusOptions', () => {
  it('returns the five status options in order', () => {
    expect(importCsvStatusOptions()).toEqual([
      { text: 'Pending', key: 'pending' },
      { text: 'In Progress', key: 'in_progress' },
      { text: 'Success', key: 'success' },
      { text: 'Partially Processed', key: 'partially_processed' },
      { text: 'Failed', key: 'failed' },
    ])
  })

  it('returns a fresh array on each call', () => {
    expect(importCsvStatusOptions()).not.toBe(importCsvStatusOptions())
  })

  it('every entry has a string text and key', () => {
    for (const opt of importCsvStatusOptions()) {
      expect(typeof opt.text).toBe('string')
      expect(typeof opt.key).toBe('string')
    }
  })
})
