import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import duration from '@src/filters/duration'

describe('duration filter', () => {
  // ──────────────────────────────────────────────
  // Falsy values → '---' (line 76)
  // ──────────────────────────────────────────────
  it('returns --- for 0', () => {
    expect(duration(0)).toBe('---')
  })

  it('returns --- for null', () => {
    expect(duration(null)).toBe('---')
  })

  it('returns --- for undefined', () => {
    expect(duration(undefined)).toBe('---')
  })

  it('returns --- for empty string', () => {
    expect(duration('')).toBe('---')
  })

  it('returns --- for false', () => {
    expect(duration(false)).toBe('---')
  })

  // ──────────────────────────────────────────────
  // Humanized mode (line 9-11)
  // ──────────────────────────────────────────────
  it('returns humanized duration when isHumanize is true', () => {
    const oneHour = 3600000
    const result = duration(oneHour, null, true)
    expect(result).toBe('an hour')
  })

  it('handles negative values in humanize mode (Math.abs)', () => {
    const result = duration(-3600000, null, true)
    expect(result).toBe('an hour')
  })

  it('humanizes small durations (seconds)', () => {
    const result = duration(5000, null, true)
    expect(result).toBe('a few seconds')
  })

  // ──────────────────────────────────────────────
  // Non-humanized formatting with humanize-duration (line 22-35)
  // ──────────────────────────────────────────────
  it('formats milliseconds into human-readable string', () => {
    const tenMinutes = 600000
    const result = duration(tenMinutes)
    expect(result).toContain('10 minutes')
  })

  it('formats hours correctly', () => {
    const twoHours = 7200000
    const result = duration(twoHours)
    expect(result).toContain('2 hours')
  })

  it('formats days correctly', () => {
    const threeDays = 3 * 24 * 3600000
    const result = duration(threeDays)
    expect(result).toContain('3 days')
  })

  it('limits to largest 3 units', () => {
    // 1 day, 2 hours, 30 minutes, 15 seconds
    const value = 24 * 3600000 + 2 * 3600000 + 30 * 60000 + 15000
    const result = duration(value)
    // Should show at most 3 units (largest:3), so 1 day 2 hours 30 minutes, no seconds
    expect(result).toContain('1 day')
    expect(result).toContain('2 hours')
    expect(result).toContain('30 minutes')
    expect(result).not.toContain('15 seconds')
  })

  // ──────────────────────────────────────────────
  // Suffix — defaultValue in the past (line 12-15)
  // ──────────────────────────────────────────────
  it('appends "ago" suffix when defaultValue is in the past', () => {
    // defaultValue whose absolute value is less than now → "ago"
    const pastTimestamp = 1000 // very small, definitely < Date.now()
    const result = duration(60000, pastTimestamp)
    expect(result.trim()).toContain('ago')
  })

  // ──────────────────────────────────────────────
  // Prefix — defaultValue in the future (line 16-19)
  // ──────────────────────────────────────────────
  it('prepends "in" prefix when defaultValue is in the future', () => {
    // defaultValue whose absolute value is greater than now
    const futureTimestamp = Date.now() + 100000000000 // far future
    const result = duration(60000, futureTimestamp)
    expect(result.trim()).toMatch(/^in/)
  })

  it('has no prefix/suffix when defaultValue is null', () => {
    const result = duration(60000, null)
    const trimmed = result.trim()
    expect(trimmed).not.toMatch(/^in /)
    expect(trimmed).not.toMatch(/ago$/)
  })

  // ──────────────────────────────────────────────
  // dateOnly flag (line 31-33)
  // ──────────────────────────────────────────────
  it('only shows years, months, days when dateOnly is true', () => {
    // 400 days worth of ms
    const value = 400 * 24 * 3600000
    const result = duration(value, null, false, true)
    // Should show years/months/days, not hours/minutes/seconds
    expect(result).not.toContain('hours')
    expect(result).not.toContain('minutes')
    expect(result).not.toContain('seconds')
  })

  it('shows time units when dateOnly is false (default)', () => {
    // 1 day + 2 hours
    const value = 24 * 3600000 + 2 * 3600000
    const result = duration(value, null, false, false)
    expect(result).toContain('2 hours')
  })

  // ──────────────────────────────────────────────
  // Edge: both prefix and suffix are empty strings
  // ──────────────────────────────────────────────
  it('handles defaultValue of 0 (no prefix, no suffix)', () => {
    const result = duration(60000, 0)
    const trimmed = result.trim()
    expect(trimmed).toBe('1 minute')
  })
})
