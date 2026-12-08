import { describe, it, expect } from 'vitest'
import { availableSmartFields } from '../utils.js'

describe('smart-suggestions/helpers/utils', () => {
  it('exports availableSmartFields as an array', () => {
    expect(Array.isArray(availableSmartFields)).toBe(true)
  })

  it('contains exactly two fields: category + technician_group', () => {
    expect(availableSmartFields).toEqual(['category', 'technician_group'])
  })
})
