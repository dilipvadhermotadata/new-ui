import { describe, it, expect } from 'vitest'
import { availableSmartFields } from '../utils'

describe('smart-suggestion helpers/utils', () => {
  it('exports availableSmartFields as an array', () => {
    expect(Array.isArray(availableSmartFields)).toBe(true)
  })

  it('contains category', () => {
    expect(availableSmartFields).toContain('category')
  })

  it('contains technician_group', () => {
    expect(availableSmartFields).toContain('technician_group')
  })

  it('has exactly 2 fields', () => {
    expect(availableSmartFields).toHaveLength(2)
  })
})
