/**
 * Test type: Unit (pure helper)
 * Covers: the numbered "Set …" auto-description shared by five record drawers.
 */
import { describe, it, expect } from 'vitest'
import { formatSetDescriptions } from '../set-description'

describe('formatSetDescriptions', () => {
  it('numbers each configured action from 1', () => {
    expect(formatSetDescriptions(['Status to Open', 'Priority to High'])).toBe(
      '1. Set Status to Open\n2. Set Priority to High'
    )
  })

  it('drops empty entries before numbering, so numbers stay contiguous', () => {
    expect(formatSetDescriptions(['Status to Open', '', null, 'Priority to High'])).toBe(
      '1. Set Status to Open\n2. Set Priority to High'
    )
  })

  it('trims stray whitespace — the behaviour four of the five copies lacked', () => {
    expect(formatSetDescriptions(['  Status to Open  '])).toBe('1. Set Status to Open')
  })

  it('returns an empty string for no descriptions', () => {
    expect(formatSetDescriptions([])).toBe('')
    expect(formatSetDescriptions(undefined)).toBe('')
  })
})
