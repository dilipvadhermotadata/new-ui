import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import moment from 'moment-timezone'

vi.mock('@/utils/auth', () => ({
  getCurrentUser: () => ({ timezone: 'Asia/Kolkata' }),
}))

import { getDateRangeFromOption } from '../data-filters'

describe('getDateRangeFromOption', () => {
  // TFS-35660 anchor: Friday 8 May 2026 in user's TZ.
  // Per spec the user's local current week is 4-May (Mon) .. 10-May (Sun),
  // so "Last Week" must resolve to 27-Apr (Mon) .. 3-May (Sun).
  // "Last Month" must resolve to 1-Apr 00:00 .. 30-Apr 23:59.
  const ANCHOR = moment.tz('2026-05-08 12:00:00', 'Asia/Kolkata').valueOf()

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(ANCHOR))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('existing presets (regression)', () => {
    it('today returns full day in user TZ', () => {
      const r = getDateRangeFromOption('today')
      expect(r.startDate).toBe(
        moment.tz('2026-05-08', 'Asia/Kolkata').startOf('day').utc().unix() * 1000
      )
      expect(r.endDate).toBe(
        moment.tz('2026-05-08', 'Asia/Kolkata').endOf('day').utc().unix() * 1000
      )
    })

    it('this_week returns Mon..Sun of current iso week', () => {
      const r = getDateRangeFromOption('this_week')
      expect(r.startDate).toBe(
        moment.tz('2026-05-04', 'Asia/Kolkata').startOf('day').utc().unix() * 1000
      )
      expect(r.endDate).toBe(
        moment.tz('2026-05-10', 'Asia/Kolkata').endOf('day').utc().unix() * 1000
      )
    })

    it('this_month returns full current month', () => {
      const r = getDateRangeFromOption('this_month')
      expect(r.startDate).toBe(
        moment.tz('2026-05-01', 'Asia/Kolkata').startOf('day').utc().unix() * 1000
      )
      expect(r.endDate).toBe(
        moment.tz('2026-05-31', 'Asia/Kolkata').endOf('day').utc().unix() * 1000
      )
    })
  })

  // TFS-35660 — the new presets
  describe('last_week (TFS-35660)', () => {
    it('returns previous completed iso week (Mon 27-Apr .. Sun 3-May) in user TZ', () => {
      const r = getDateRangeFromOption('last_week')
      expect(r.startDate).toBe(
        moment.tz('2026-04-27', 'Asia/Kolkata').startOf('day').utc().unix() * 1000
      )
      expect(r.endDate).toBe(
        moment.tz('2026-05-03', 'Asia/Kolkata').endOf('day').utc().unix() * 1000
      )
    })

    it('returns Mon..Sun shape (7 days span)', () => {
      const r = getDateRangeFromOption('last_week')
      // span ~ 7 days minus 1ms (endOf day)
      const spanMs = r.endDate - r.startDate
      expect(spanMs).toBeGreaterThanOrEqual(6 * 24 * 60 * 60 * 1000)
      expect(spanMs).toBeLessThan(7 * 24 * 60 * 60 * 1000)
    })

    it('honours iso week even when "today" is Sunday', () => {
      // Sunday 10-May-2026 — current week = 4 May .. 10 May, last week = 27 Apr .. 3 May
      vi.setSystemTime(new Date(moment.tz('2026-05-10 12:00', 'Asia/Kolkata').valueOf()))
      const r = getDateRangeFromOption('last_week')
      expect(r.startDate).toBe(
        moment.tz('2026-04-27', 'Asia/Kolkata').startOf('day').utc().unix() * 1000
      )
      expect(r.endDate).toBe(
        moment.tz('2026-05-03', 'Asia/Kolkata').endOf('day').utc().unix() * 1000
      )
    })

    it('honours iso week when "today" is Monday (next week begins)', () => {
      // Monday 11-May-2026 — current week = 11 May .. 17 May, last week = 4 May .. 10 May
      vi.setSystemTime(new Date(moment.tz('2026-05-11 12:00', 'Asia/Kolkata').valueOf()))
      const r = getDateRangeFromOption('last_week')
      expect(r.startDate).toBe(
        moment.tz('2026-05-04', 'Asia/Kolkata').startOf('day').utc().unix() * 1000
      )
      expect(r.endDate).toBe(
        moment.tz('2026-05-10', 'Asia/Kolkata').endOf('day').utc().unix() * 1000
      )
    })
  })

  describe('last_month (TFS-35660)', () => {
    it('returns previous completed calendar month (1-Apr .. 30-Apr) in user TZ', () => {
      const r = getDateRangeFromOption('last_month')
      expect(r.startDate).toBe(
        moment.tz('2026-04-01', 'Asia/Kolkata').startOf('day').utc().unix() * 1000
      )
      expect(r.endDate).toBe(
        moment.tz('2026-04-30', 'Asia/Kolkata').endOf('day').utc().unix() * 1000
      )
    })

    it('handles year boundary — January resolves to December of previous year', () => {
      vi.setSystemTime(new Date(moment.tz('2026-01-15 10:00', 'Asia/Kolkata').valueOf()))
      const r = getDateRangeFromOption('last_month')
      expect(r.startDate).toBe(
        moment.tz('2025-12-01', 'Asia/Kolkata').startOf('day').utc().unix() * 1000
      )
      expect(r.endDate).toBe(
        moment.tz('2025-12-31', 'Asia/Kolkata').endOf('day').utc().unix() * 1000
      )
    })

    it('handles February — picks January with 31 days', () => {
      vi.setSystemTime(new Date(moment.tz('2026-02-15 10:00', 'Asia/Kolkata').valueOf()))
      const r = getDateRangeFromOption('last_month')
      expect(r.startDate).toBe(
        moment.tz('2026-01-01', 'Asia/Kolkata').startOf('day').utc().unix() * 1000
      )
      expect(r.endDate).toBe(
        moment.tz('2026-01-31', 'Asia/Kolkata').endOf('day').utc().unix() * 1000
      )
    })

    it('handles 31->30 day rollover (March -> Feb)', () => {
      // 31-Mar — last month = Feb (28/29 days, NOT 31)
      vi.setSystemTime(new Date(moment.tz('2026-03-31 10:00', 'Asia/Kolkata').valueOf()))
      const r = getDateRangeFromOption('last_month')
      expect(r.startDate).toBe(
        moment.tz('2026-02-01', 'Asia/Kolkata').startOf('day').utc().unix() * 1000
      )
      expect(r.endDate).toBe(
        moment.tz('2026-02-28', 'Asia/Kolkata').endOf('day').utc().unix() * 1000
      )
    })
  })

  describe('default branch', () => {
    it('returns undefined for unknown option (preserves existing behaviour)', () => {
      expect(getDateRangeFromOption('not_a_real_preset')).toBeUndefined()
    })
  })
})

describe('getTimeRangeOptions / getAutoRefreshOptions', () => {
  it('lists the time ranges with translated labels', async () => {
    const { getTimeRangeOptions } = await import('../data-filters')
    const options = getTimeRangeOptions((k) => `t:${k}`)
    expect(options.map((o) => o.key)).toEqual([
      'today',
      'last_7_days',
      'last_15_days',
      'last_30_days',
      'this_week',
      'this_month',
      'last_week',
      'last_month',
      'custom',
    ])
    expect(options[1].text).toBe('t:last7days')
  })

  it('lists none plus minute durations for auto refresh', async () => {
    const { getAutoRefreshOptions } = await import('../data-filters')
    const options = getAutoRefreshOptions((k, p) => (p ? `${k}:${p.minutes}` : k))
    expect(options.map((o) => o.key)).toEqual([0, 5, 10, 15, 20, 30])
    expect(options[0].text).toBe('none')
    expect(options[2].text).toBe('duration_minutes:10')
  })
})
