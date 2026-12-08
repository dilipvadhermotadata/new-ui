import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock dependencies before imports
vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key, params) => {
    if (params) return `${key}`
    return key
  }),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((value) => `formatted:${value}`),
}))

vi.mock('@/state/organization/organizationStore', () => ({
  useOrganizationStore: vi.fn(() => ({
    organization: { dateFormat: 'DD/MM/YYYY', dateTimeFormat: 'DD/MM/YYYY HH:mm' },
  })),
}))

vi.mock('@utils/auth', () => ({
  getCurrentUser: vi.fn(() => ({ timezone: 'UTC' })),
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

import { formatDateTime, formatDate, formatRelativeDate } from '../date'
import Moment from '../moment'

describe('date utility', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('formatDateTime', () => {
    it('returns empty string for null', () => {
      expect(formatDateTime(null)).toBe('')
    })

    it('returns empty string for undefined', () => {
      expect(formatDateTime(undefined)).toBe('')
    })

    it('returns empty string for empty string', () => {
      expect(formatDateTime('')).toBe('')
    })

    it('formats a numeric timestamp (epoch ms)', () => {
      // 2023-01-15 12:00:00 UTC = 1673784000000 ms
      const result = formatDateTime(1673784000000)
      expect(result).toBeTruthy()
      expect(typeof result).toBe('string')
      expect(result.length).toBeGreaterThan(0)
    })

    it('formats a string of digits as epoch ms', () => {
      const result = formatDateTime('1673784000000')
      expect(result).toBeTruthy()
      expect(typeof result).toBe('string')
    })

    it('formats an ISO date string', () => {
      const result = formatDateTime('2023-06-15T10:30:00Z')
      expect(result).toBeTruthy()
      expect(typeof result).toBe('string')
    })

    it('formats a Moment instance', () => {
      const m = Moment('2023-06-15T10:30:00Z')
      const result = formatDateTime(m)
      expect(result).toBeTruthy()
    })

    it('uses custom format when provided', () => {
      const result = formatDateTime(1673784000000, 'YYYY-MM-DD')
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })

    it('uses default format when no format specified', () => {
      const result = formatDateTime(1673784000000)
      // Default format includes weekday, month, day, year, and time
      expect(result).toBeTruthy()
    })

    it('handles 0 as a valid value', () => {
      const result = formatDateTime(0)
      expect(result).toBeTruthy()
      expect(result).not.toBe('')
    })
  })

  describe('formatDate', () => {
    it('returns empty string for null', () => {
      expect(formatDate(null)).toBe('')
    })

    it('formats a timestamp as date only', () => {
      const result = formatDate(1673784000000)
      expect(result).toBeTruthy()
      expect(typeof result).toBe('string')
    })

    it('uses custom format when provided', () => {
      const result = formatDate(1673784000000, 'YYYY/MM/DD')
      expect(result).toMatch(/^\d{4}\/\d{2}\/\d{2}$/)
    })

    it('delegates to formatDateTime', () => {
      const dateResult = formatDate(1673784000000, 'YYYY-MM-DD')
      const dateTimeResult = formatDateTime(1673784000000, 'YYYY-MM-DD')
      expect(dateResult).toBe(dateTimeResult)
    })
  })

  describe('formatRelativeDate', () => {
    it('returns empty string for null', () => {
      expect(formatRelativeDate(null)).toBe('')
    })

    it('returns empty string for undefined', () => {
      expect(formatRelativeDate(undefined)).toBe('')
    })

    it('returns empty string for empty string', () => {
      expect(formatRelativeDate('')).toBe('')
    })

    it('returns "today" for current date', () => {
      const now = Date.now()
      const result = formatRelativeDate(now)
      expect(result).toBe('today')
    })

    it('returns time for today when showTimeForToday is true', () => {
      const now = Date.now()
      const result = formatRelativeDate(now, { showTimeForToday: true })
      // Should return a time string (e.g., "2:30 PM")
      expect(result).toBeTruthy()
      expect(result).not.toBe('today')
    })

    it('returns "yesterday" for previous day', () => {
      const yesterday = Moment().subtract(1, 'day').valueOf()
      const result = formatRelativeDate(yesterday)
      expect(result).toBe('yesterday')
    })

    it('returns weekday for date within current week', () => {
      // Get a date that's after start of current week but not today/yesterday
      const startOfWeek = Moment().startOf('week')
      const today = Moment()
      const daysSinceWeekStart = today.diff(startOfWeek, 'days')

      if (daysSinceWeekStart >= 3) {
        // If we're past Wednesday, use a date earlier this week
        const earlierThisWeek = Moment().startOf('week').add(1, 'day')
        if (!earlierThisWeek.isSame(today, 'day') && !earlierThisWeek.isSame(Moment().subtract(1, 'day'), 'day')) {
          const result = formatRelativeDate(earlierThisWeek.valueOf())
          // Should return a weekday name
          expect(result).toBeTruthy()
        }
      }
    })

    it('returns formatted date for older dates', () => {
      const oldDate = Moment().subtract(2, 'weeks').valueOf()
      const result = formatRelativeDate(oldDate)
      expect(result).toBeTruthy()
      // Uses datetime filter for older dates
      expect(result).toContain('formatted:')
    })

    it('handles unix timestamps in seconds', () => {
      // A unix timestamp in seconds (less than 1e12)
      const unixSeconds = Math.floor(Date.now() / 1000)
      const result = formatRelativeDate(unixSeconds)
      expect(result).toBe('today')
    })

    it('handles unix timestamps in milliseconds', () => {
      const unixMs = Date.now()
      const result = formatRelativeDate(unixMs)
      expect(result).toBe('today')
    })

    it('handles ISO string timestamps', () => {
      const todayIso = Moment().toISOString()
      const result = formatRelativeDate(todayIso)
      expect(result).toBe('today')
    })

    it('handles Moment instances', () => {
      const m = Moment()
      const result = formatRelativeDate(m)
      expect(result).toBe('today')
    })

    it('returns empty string for invalid date', () => {
      expect(formatRelativeDate('not-a-date')).toBe('')
    })

    it('returns empty string for non-date objects', () => {
      expect(formatRelativeDate({})).toBe('')
    })

    it('uses short weekday format when shortWeekday is true', () => {
      const startOfWeek = Moment().startOf('week')
      const today = Moment()
      const daysSinceWeekStart = today.diff(startOfWeek, 'days')

      if (daysSinceWeekStart >= 3) {
        const earlierThisWeek = Moment().startOf('week').add(1, 'day')
        if (!earlierThisWeek.isSame(today, 'day') && !earlierThisWeek.isSame(Moment().subtract(1, 'day'), 'day')) {
          const shortResult = formatRelativeDate(earlierThisWeek.valueOf(), { shortWeekday: true })
          const longResult = formatRelativeDate(earlierThisWeek.valueOf(), { shortWeekday: false })
          // Short format (ddd) is shorter than long format (dddd)
          expect(shortResult.length).toBeLessThanOrEqual(longResult.length)
        }
      }
    })

    it('returns empty string for whitespace-only string', () => {
      expect(formatRelativeDate('   ')).toBe('')
    })

    it('returns empty string for false', () => {
      expect(formatRelativeDate(false)).toBe('')
    })

    it('handles 0 as a valid numeric timestamp (epoch)', () => {
      // 0 should be treated as a valid value (epoch start)
      const result = formatRelativeDate(0)
      expect(result).not.toBe('')
    })
  })

  describe('formatDateTime additional edge cases', () => {
    it('handles negative number as epoch ms', () => {
      const result = formatDateTime(-1000)
      expect(result).toBeTruthy()
      expect(typeof result).toBe('string')
    })

    it('handles negative digit string', () => {
      const result = formatDateTime('-1000')
      expect(result).toBeTruthy()
      expect(typeof result).toBe('string')
    })

    it('formats with time-only format', () => {
      const result = formatDateTime(1673784000000, 'hh:mm A')
      expect(result).toMatch(/\d{2}:\d{2} (AM|PM)/)
    })
  })

  describe('formatDate additional edge cases', () => {
    it('returns empty string for undefined', () => {
      expect(formatDate(undefined)).toBe('')
    })

    it('returns empty string for empty string', () => {
      expect(formatDate('')).toBe('')
    })

    it('formats with MM/DD/YYYY format', () => {
      const result = formatDate(1673784000000, 'MM/DD/YYYY')
      expect(result).toMatch(/^\d{2}\/\d{2}\/\d{4}$/)
    })
  })
})
