import { describe, it, expect, vi, beforeEach } from 'vitest'
import Moment from 'moment'
import 'moment-timezone'

// Default mocks – overridden per test via mockReturnValue / mockImplementation
const mockGetCurrentUser = vi.fn(() => null)
const mockUseOrganizationComputed = vi.fn(() => ({
  organization: { value: {} },
}))

vi.mock('@utils/auth', () => ({
  getCurrentUser: (...args) => mockGetCurrentUser(...args),
}))

vi.mock('@/state/organization', () => ({
  useOrganizationComputed: (...args) => mockUseOrganizationComputed(...args),
}))

import datetime from '@src/filters/datetime'

describe('datetime filter', () => {
  beforeEach(() => {
    mockGetCurrentUser.mockReturnValue(null)
    mockUseOrganizationComputed.mockReturnValue({
      organization: { value: {} },
    })
  })

  // ──────────────────────────────────────────────
  // Falsy / empty value guard (line 12-14)
  // ──────────────────────────────────────────────
  it('returns empty string for null', () => {
    expect(datetime(null)).toBe('')
  })

  it('returns empty string for undefined', () => {
    expect(datetime(undefined)).toBe('')
  })

  it('returns empty string for 0', () => {
    expect(datetime(0)).toBe('')
  })

  it('returns empty string for empty string', () => {
    expect(datetime('')).toBe('')
  })

  // ──────────────────────────────────────────────
  // Numeric timestamp formatting (line 40-47)
  // ──────────────────────────────────────────────
  it('formats numeric timestamps without timezone', () => {
    const timestamp = '1704067200000' // Jan 1, 2024 00:00:00 UTC
    const result = datetime(timestamp)
    expect(typeof result).toBe('string')
    expect(result.length).toBeGreaterThan(0)
  })

  it('supports custom format for numeric timestamps', () => {
    const timestamp = '1704067200000'
    const result = datetime(timestamp, 'YYYY-MM-DD')
    expect(result).toMatch(/\d{4}-\d{2}-\d{2}/)
  })

  // ──────────────────────────────────────────────
  // Non-numeric strings (line 50)
  // ──────────────────────────────────────────────
  it('returns non-numeric strings as-is', () => {
    expect(datetime('IST')).toBe('IST')
    expect(datetime('hello')).toBe('hello')
  })

  // ──────────────────────────────────────────────
  // Negative numeric strings (line 40 regex /^-?\d+$/)
  // ──────────────────────────────────────────────
  it('formats negative numeric strings as timestamps', () => {
    const result = datetime('-1000000')
    expect(typeof result).toBe('string')
    expect(result.length).toBeGreaterThan(0)
  })

  // ──────────────────────────────────────────────
  // useTime parameter (line 17) — dateFormat vs dateTimeFormat
  // ──────────────────────────────────────────────
  it('uses dateFormat key when useTime is false', () => {
    mockUseOrganizationComputed.mockReturnValue({
      organization: { value: { dateFormat: 'YYYY/MM/DD' } },
    })
    const timestamp = '1704067200000'
    const result = datetime(timestamp, undefined, false)
    expect(result).toMatch(/\d{4}\/\d{2}\/\d{2}/)
  })

  it('uses dateTimeFormat key when useTime is true (default)', () => {
    mockUseOrganizationComputed.mockReturnValue({
      organization: { value: { dateTimeFormat: 'YYYY-MM-DD HH:mm' } },
    })
    const timestamp = '1704067200000'
    const result = datetime(timestamp, undefined, true)
    expect(result).toMatch(/\d{4}-\d{2}-\d{2}/)
  })

  // ──────────────────────────────────────────────
  // Organization format override (line 19-21)
  // ──────────────────────────────────────────────
  it('applies organization dateTimeFormat when present', () => {
    mockUseOrganizationComputed.mockReturnValue({
      organization: { value: { dateTimeFormat: 'DD/MM/YYYY HH:mm' } },
    })
    const timestamp = '1704067200000'
    const result = datetime(timestamp)
    // Should use the org format DD/MM/YYYY
    expect(result).toMatch(/\d{2}\/\d{2}\/\d{4}/)
  })

  it('handles organization.value being null', () => {
    mockUseOrganizationComputed.mockReturnValue({
      organization: { value: null },
    })
    const timestamp = '1704067200000'
    const result = datetime(timestamp)
    expect(typeof result).toBe('string')
    expect(result.length).toBeGreaterThan(0)
  })

  // ──────────────────────────────────────────────
  // Current user format override (line 22-24)
  // ──────────────────────────────────────────────
  it('applies currentUser dateTimeFormat when present (overrides org)', () => {
    mockUseOrganizationComputed.mockReturnValue({
      organization: { value: { dateTimeFormat: 'DD/MM/YYYY HH:mm' } },
    })
    mockGetCurrentUser.mockReturnValue({
      dateTimeFormat: 'MM-DD-YYYY hh:mm A',
    })
    const timestamp = '1704067200000'
    const result = datetime(timestamp)
    // User format takes precedence — MM-DD-YYYY
    expect(result).toMatch(/\d{2}-\d{2}-\d{4}/)
  })

  it('applies currentUser dateFormat when useTime is false', () => {
    mockGetCurrentUser.mockReturnValue({
      dateFormat: 'DD.MM.YYYY',
    })
    const timestamp = '1704067200000'
    const result = datetime(timestamp, undefined, false)
    expect(result).toMatch(/\d{2}\.\d{2}\.\d{4}/)
  })

  // ──────────────────────────────────────────────
  // Timezone handling (line 26-33)
  // ──────────────────────────────────────────────
  it('formats numeric timestamp with valid timezone', () => {
    mockGetCurrentUser.mockReturnValue({
      timezone: 'America/New_York',
    })
    const timestamp = '1704067200000'
    const result = datetime(timestamp)
    expect(typeof result).toBe('string')
    expect(result.length).toBeGreaterThan(0)
  })

  it('ignores invalid timezone and formats without tz', () => {
    mockGetCurrentUser.mockReturnValue({
      timezone: 'Invalid/Timezone_Zone',
    })
    const timestamp = '1704067200000'
    const result = datetime(timestamp)
    // Should still format successfully, just without tz
    expect(typeof result).toBe('string')
    expect(result.length).toBeGreaterThan(0)
  })

  it('handles currentUser with no timezone property', () => {
    mockGetCurrentUser.mockReturnValue({
      dateTimeFormat: 'YYYY-MM-DD',
    })
    const timestamp = '1704067200000'
    const result = datetime(timestamp)
    expect(result).toMatch(/\d{4}-\d{2}-\d{2}/)
  })

  // ──────────────────────────────────────────────
  // Moment object input (line 34-38)
  // ──────────────────────────────────────────────
  it('formats Moment objects without timezone', () => {
    const m = Moment('2024-01-01T00:00:00Z')
    const result = datetime(m)
    expect(typeof result).toBe('string')
    expect(result.length).toBeGreaterThan(0)
  })

  it('formats Moment objects with valid timezone', () => {
    mockGetCurrentUser.mockReturnValue({
      timezone: 'America/New_York',
    })
    const m = Moment('2024-01-01T00:00:00Z')
    const result = datetime(m)
    expect(typeof result).toBe('string')
    expect(result.length).toBeGreaterThan(0)
  })

  it('formats Moment object with custom format', () => {
    const m = Moment('2024-06-15T10:30:00Z')
    const result = datetime(m, 'YYYY-MM-DD')
    expect(result).toMatch(/2024-06-15/)
  })

  // ──────────────────────────────────────────────
  // Numeric timestamp with timezone (line 41-44)
  // ──────────────────────────────────────────────
  it('formats numeric timestamp with timezone applied', () => {
    mockGetCurrentUser.mockReturnValue({
      timezone: 'UTC',
    })
    const timestamp = '1704067200000'
    const result = datetime(timestamp)
    expect(typeof result).toBe('string')
    expect(result.length).toBeGreaterThan(0)
  })

  // ──────────────────────────────────────────────
  // Edge: Moment.tz not loaded (line 31)
  // ──────────────────────────────────────────────
  it('handles case where Moment.tz is not available', () => {
    const origTz = Moment.tz
    try {
      Moment.tz = undefined
      mockGetCurrentUser.mockReturnValue({
        timezone: 'America/New_York',
      })
      const timestamp = '1704067200000'
      const result = datetime(timestamp)
      expect(typeof result).toBe('string')
      expect(result.length).toBeGreaterThan(0)
    } finally {
      Moment.tz = origTz
    }
  })
})
