import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import daytime from '@src/filters/daytime'

describe('daytime filter', () => {
  // ──────────────────────────────────────────────
  // Zero / null / undefined guard (line 7-8)
  // ──────────────────────────────────────────────
  it('returns "0 minutes" for 0', () => {
    expect(daytime(0)).toBe('0 minutes')
  })

  it('returns "0 minutes" for null', () => {
    expect(daytime(null)).toBe('0 minutes')
  })

  it('returns "0 minutes" for undefined', () => {
    expect(daytime(undefined)).toBe('0 minutes')
  })

  // ──────────────────────────────────────────────
  // Minutes (line 16-21 — 'minutes' in hierarchy)
  // ──────────────────────────────────────────────
  it('shows minutes for small durations', () => {
    const result = daytime(30 * 60 * 1000) // 30 minutes
    expect(result).toBe('30 minutes')
  })

  it('shows 1 minute', () => {
    const result = daytime(1 * 60 * 1000) // 1 minute
    expect(result).toBe('1 minutes')
  })

  // ──────────────────────────────────────────────
  // Hours (line 16-21 — 'hours' in hierarchy)
  // ──────────────────────────────────────────────
  it('shows hours for hour-level durations', () => {
    const result = daytime(2 * 60 * 60 * 1000) // 2 hours
    expect(result).toBe('2 hours')
  })

  it('shows 1 hour for exactly 1 hour', () => {
    const result = daytime(60 * 60 * 1000) // 1 hour
    expect(result).toBe('1 hours')
  })

  // ──────────────────────────────────────────────
  // Days (line 16-21 — 'days' in hierarchy)
  // ──────────────────────────────────────────────
  it('shows days for day-level durations', () => {
    const result = daytime(3 * 24 * 60 * 60 * 1000) // 3 days
    expect(result).toBe('3 days')
  })

  it('shows 1 day for exactly 1 day', () => {
    const result = daytime(24 * 60 * 60 * 1000) // 1 day
    expect(result).toBe('1 days')
  })

  // ──────────────────────────────────────────────
  // Months (line 16-21 — 'months' in hierarchy)
  // ──────────────────────────────────────────────
  it('shows months for month-level durations', () => {
    const result = daytime(30 * 24 * 60 * 60 * 1000) // ~1 month
    expect(result).toBe('1 months')
  })

  it('shows days for 60-day duration (not exact months)', () => {
    const result = daytime(60 * 24 * 60 * 60 * 1000) // 60 days
    expect(result).toBe('60 days')
  })

  // ──────────────────────────────────────────────
  // Prefers larger units when value is an exact integer in that unit
  // ──────────────────────────────────────────────
  it('prefers months over days when value is exactly N months', () => {
    // Exactly 1 month = 30 days in ms
    const result = daytime(30 * 24 * 60 * 60 * 1000)
    expect(result).toBe('1 months')
  })

  // ──────────────────────────────────────────────
  // Fallback to raw hours (line 25)
  // When no unit in hierarchy matches an integer value
  // ──────────────────────────────────────────────
  it('falls back to hours for fractional non-integer values', () => {
    // A value that does not convert to a nice integer in any unit
    // 90 seconds = 1.5 minutes (not integer), 0.025 hours, etc.
    const ninetySeconds = 90 * 1000
    const result = daytime(ninetySeconds)
    // 90s = 1.5 minutes → not integer, 0.025 hours → not integer
    // The isInteger check: Math.abs(1.5 - 2) = 0.5 >= 0.02 → fails
    // So it falls through all units to the fallback
    expect(result).toContain('hours')
  })

  it('falls back to hours for values not matching any integer unit', () => {
    // 45 seconds in ms → 0.75 minutes, 0.0125 hours, etc.
    const fortyFiveSeconds = 45 * 1000
    const result = daytime(fortyFiveSeconds)
    expect(result).toContain('hours')
  })

  // ──────────────────────────────────────────────
  // Edge: very small non-zero values
  // ──────────────────────────────────────────────
  it('handles very small ms values (1 ms)', () => {
    const result = daytime(1)
    // 1ms → months=0, days=0, hours=0, minutes=0.0000167
    // None >= 1, so fallback to hours
    expect(result).toContain('hours')
  })

  // ──────────────────────────────────────────────
  // Edge: large values
  // ──────────────────────────────────────────────
  it('handles very large values (90 days)', () => {
    const result = daytime(90 * 24 * 60 * 60 * 1000) // 90 days
    expect(result).toBe('90 days')
  })
})
