import { describe, it, expect } from 'vitest'

import { DEFAULT_FONT_SIZES } from '../font-size'

describe('DEFAULT_FONT_SIZES', () => {
  it('exports an array', () => {
    expect(Array.isArray(DEFAULT_FONT_SIZES)).toBe(true)
  })

  it('offers thirteen sizes', () => {
    expect(DEFAULT_FONT_SIZES).toHaveLength(13)
  })

  it('lists the expected sizes in order', () => {
    expect(DEFAULT_FONT_SIZES).toEqual([
      '8',
      '10',
      '12',
      '14',
      '16',
      '18',
      '20',
      '24',
      '30',
      '36',
      '48',
      '60',
      '72',
    ])
  })

  it('stores every size as a string, as the editor dropdown expects', () => {
    DEFAULT_FONT_SIZES.forEach((size) => expect(typeof size).toBe('string'))
  })

  it('carries no unit suffix', () => {
    DEFAULT_FONT_SIZES.forEach((size) => expect(size).toMatch(/^\d+$/))
  })

  it('is sorted ascending', () => {
    const numbers = DEFAULT_FONT_SIZES.map(Number)
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b))
  })

  it('has no duplicates', () => {
    expect(new Set(DEFAULT_FONT_SIZES).size).toBe(DEFAULT_FONT_SIZES.length)
  })

  it('keeps every size positive and within a sane editor range', () => {
    DEFAULT_FONT_SIZES.map(Number).forEach((size) => {
      expect(size).toBeGreaterThan(0)
      expect(size).toBeLessThanOrEqual(72)
    })
  })
})
