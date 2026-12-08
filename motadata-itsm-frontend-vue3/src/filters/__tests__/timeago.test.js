import { describe, it, expect } from 'vitest'
import Moment from 'moment'
import timeago from '@src/filters/timeago'

describe('timeago filter', () => {
  // ──────────────────────────────────────────────
  // Falsy / non-positive guard (line 4)
  // ──────────────────────────────────────────────
  it('returns empty string for null', () => {
    expect(timeago(null)).toBe('')
  })

  it('returns empty string for undefined', () => {
    expect(timeago(undefined)).toBe('')
  })

  it('returns empty string for 0', () => {
    expect(timeago(0)).toBe('')
  })

  it('returns empty string for negative values', () => {
    expect(timeago(-1)).toBe('')
  })

  it('returns empty string for empty string', () => {
    expect(timeago('')).toBe('')
  })

  it('returns empty string for false', () => {
    expect(timeago(false)).toBe('')
  })

  // ──────────────────────────────────────────────
  // Moment object input (line 7-8)
  // ──────────────────────────────────────────────
  it('returns fromNow() for a Moment object', () => {
    const m = Moment().subtract(5, 'minutes')
    const result = timeago(m)
    expect(result).toContain('minutes ago')
  })

  it('returns fromNow() for a Moment object in the past (hours)', () => {
    const m = Moment().subtract(3, 'hours')
    const result = timeago(m)
    expect(result).toContain('hours ago')
  })

  it('returns fromNow() for a Moment object just now', () => {
    const m = Moment()
    const result = timeago(m)
    expect(result).toContain('seconds ago')
  })

  // ──────────────────────────────────────────────
  // Numeric string timestamps (line 10-11)
  // ──────────────────────────────────────────────
  it('returns relative time for numeric timestamps (seconds ago)', () => {
    const recentTimestamp = Date.now() - 5000
    const result = timeago(String(recentTimestamp))
    expect(result).toContain('seconds ago')
  })

  it('returns relative time for timestamps far in past (hours ago)', () => {
    const hourAgo = Date.now() - 3600000
    const result = timeago(String(hourAgo))
    expect(result).toContain('ago')
  })

  it('returns relative time for timestamps far in past (days ago)', () => {
    const dayAgo = Date.now() - 86400000
    const result = timeago(String(dayAgo))
    expect(result).toContain('ago')
  })

  // ──────────────────────────────────────────────
  // Non-numeric strings (line 13)
  // ──────────────────────────────────────────────
  it('returns non-numeric strings as-is', () => {
    expect(timeago('hello')).toBe('hello')
  })

  it('returns mixed alphanumeric strings as-is', () => {
    expect(timeago('abc123')).toBe('abc123')
  })

  it('returns strings with special characters as-is', () => {
    expect(timeago('2024-01-01')).toBe('2024-01-01')
  })

  // ──────────────────────────────────────────────
  // Numeric (non-string) truthy positive value
  // ──────────────────────────────────────────────
  it('handles positive numeric values (not Moment, not digit-string)', () => {
    // A plain number like 12345 is truthy and > 0
    // typeof 12345 is 'number', not Moment, /^\d+$/.test(12345) → test coerces to string "12345" → matches
    const result = timeago(Date.now() - 10000)
    expect(result).toContain('ago')
  })
})
