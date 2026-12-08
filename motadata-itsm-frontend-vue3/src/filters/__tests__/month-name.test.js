import { describe, it, expect } from 'vitest'
import monthName from '@src/filters/month-name'

describe('monthName filter', () => {
  // ──────────────────────────────────────────────
  // Default format 'MMM' (line 3-6)
  // ──────────────────────────────────────────────
  it('returns short month name by default', () => {
    expect(monthName(1)).toBe('Jan')
    expect(monthName(3)).toBe('Mar')
    expect(monthName(6)).toBe('Jun')
    expect(monthName(9)).toBe('Sep')
    expect(monthName(12)).toBe('Dec')
  })

  // ──────────────────────────────────────────────
  // Custom format (line 3)
  // ──────────────────────────────────────────────
  it('returns full month name with MMMM format', () => {
    expect(monthName(1, 'MMMM')).toBe('January')
    expect(monthName(7, 'MMMM')).toBe('July')
    expect(monthName(12, 'MMMM')).toBe('December')
  })

  it('returns numeric month with M format', () => {
    expect(monthName(1, 'M')).toBe('1')
    expect(monthName(11, 'M')).toBe('11')
  })

  // ──────────────────────────────────────────────
  // Falsy value guard (line 4, 7)
  // ──────────────────────────────────────────────
  it('returns null as-is', () => {
    expect(monthName(null)).toBeNull()
  })

  it('returns undefined as-is', () => {
    expect(monthName(undefined)).toBeUndefined()
  })

  it('returns 0 as-is (falsy)', () => {
    expect(monthName(0)).toBe(0)
  })

  it('returns empty string as-is', () => {
    expect(monthName('')).toBe('')
  })

  it('returns false as-is', () => {
    expect(monthName(false)).toBe(false)
  })

  // ──────────────────────────────────────────────
  // String month numbers
  // ──────────────────────────────────────────────
  it('handles string month numbers', () => {
    expect(monthName('3')).toBe('Mar')
    expect(monthName('11')).toBe('Nov')
  })
})
