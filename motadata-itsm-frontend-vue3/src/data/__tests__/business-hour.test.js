import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({
  getCurrentUser: vi.fn(() => ({ timeFormat: 'HH:mm' })),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'fixed-guid'),
}))

import {
  transformBreakTime,
  transformBreakTimeForServer,
  transformBusinessHour,
  transformBusinessHourForList,
  transformBusinessHourForServer,
} from '@data/business-hour'

describe('business-hour data transformer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── transformBreakTimeForServer ──
  describe('transformBreakTimeForServer', () => {
    it('parses 24h fromTime/toTime into start/end hour+min', () => {
      expect(transformBreakTimeForServer({ fromTime: '13:30', toTime: '14:45' })).toEqual({
        startHour: 13,
        startMin: 30,
        endHour: 14,
        endMin: 45,
      })
    })

    it('preserves id when present', () => {
      expect(
        transformBreakTimeForServer({ id: 9, fromTime: '09:00', toTime: '10:00' })
      ).toMatchObject({ id: 9 })
    })

    it('omits id when not present', () => {
      const out = transformBreakTimeForServer({ fromTime: '09:00', toTime: '10:00' })
      expect(out).not.toHaveProperty('id')
    })
  })

  // ── transformBreakTime ──
  describe('transformBreakTime', () => {
    it('formats start/end into client time strings and adds a guid', () => {
      const out = transformBreakTime({ startHour: 9, startMin: 0, endHour: 10, endMin: 30 })
      expect(out).toMatchObject({
        fromTime: '09:00',
        toTime: '10:30',
        guid: 'fixed-guid',
      })
    })

    it('preserves id when present', () => {
      expect(
        transformBreakTime({ id: 4, startHour: 9, startMin: 0, endHour: 10, endMin: 0 })
      ).toMatchObject({ id: 4 })
    })

    it('round-trips with transformBreakTimeForServer', () => {
      const server = transformBreakTimeForServer({ fromTime: '08:15', toTime: '09:45' })
      const client = transformBreakTime(server)
      expect(client.fromTime).toBe('08:15')
      expect(client.toTime).toBe('09:45')
    })
  })

  // ── transformBusinessHourForList ──
  describe('transformBusinessHourForList', () => {
    it('renames whType→workingHourType and inverts disabled flag', () => {
      expect(
        transformBusinessHourForList({
          id: 1,
          name: 'IN',
          whType: 'custom',
          description: 'd',
          deleteableOob: true,
          disabled: false,
          timeZone: 'IST',
        })
      ).toEqual({
        id: 1,
        name: 'IN',
        workingHourType: 'custom',
        description: 'd',
        canDelete: true,
        enabled: true,
        timezone: 'IST',
      })
    })

    it('enabled is false when disabled is true', () => {
      expect(transformBusinessHourForList({ disabled: true }).enabled).toBe(false)
    })
  })

  // ── transformBusinessHour ──
  describe('transformBusinessHour', () => {
    it('maps server keys to client keys (whType→workingHourType, timeZone→timezone, updatebleOob→canEdit)', () => {
      const out = transformBusinessHour({
        id: 7,
        name: 'EU',
        description: 'desc',
        whType: 'all_time',
        timeZone: 'UTC',
        updatebleOob: true,
      })
      expect(out).toMatchObject({
        id: 7,
        name: 'EU',
        description: 'desc',
        workingHourType: 'all_time',
        timezone: 'UTC',
        canEdit: true,
      })
    })

    it('defaults weekHoursList/excludedTimes/holidays to []', () => {
      const out = transformBusinessHour({ id: 1 })
      expect(out.weekDayTimes).toEqual([])
      expect(out.excludedTimes).toEqual([])
      expect(out.holidays).toEqual([])
    })

    it('transforms weekHoursList via transformWeekDayTimes (capitalised day, formatted time)', () => {
      const out = transformBusinessHour({
        weekHoursList: [
          {
            id: 1,
            startHour: 9,
            startMin: 0,
            endHour: 17,
            endMin: 30,
            dayOfWeek: 'MONDAY',
            breakTimes: [],
          },
        ],
      })
      expect(out.weekDayTimes).toEqual([
        {
          id: 1,
          enabled: true,
          fromTime: '09:00',
          toTime: '17:30',
          day: 'Monday',
          breakTimes: [],
        },
      ])
    })

    it('transforms excludedTimes via transformExcludedTimes (capitalised day, name remap)', () => {
      const out = transformBusinessHour({
        excludedTimes: [
          { id: 5, excludedTimeName: 'Diwali Off', weekOfMonth: 'first', dayOfWeek: 'monday' },
        ],
      })
      expect(out.excludedTimes).toEqual([
        {
          id: 5,
          guid: 'fixed-guid',
          name: 'Diwali Off',
          dayNumber: 'first',
          day: 'Monday',
        },
      ])
    })

    it('sorts holidays by date', () => {
      const out = transformBusinessHour({
        holidays: [
          { id: 2, name: 'B', month: 12, day: 25, year: 2025, reCurringHoliday: false },
          { id: 1, name: 'A', month: 1, day: 1, year: 2025, reCurringHoliday: true },
        ],
      })
      expect(out.holidays.map((h) => h.name)).toEqual(['A', 'B'])
      expect(out.holidays[0]).toMatchObject({
        id: 1,
        guid: 'fixed-guid',
        name: 'A',
        month: 1,
        day: 1,
        year: 2025,
        isRecurringHoliday: true,
      })
    })
  })

  // ── transformBusinessHourForServer ──
  describe('transformBusinessHourForServer', () => {
    it('maps client keys to server keys', () => {
      const out = transformBusinessHourForServer({
        name: 'IN',
        description: 'desc',
        workingHourType: 'custom',
        timezone: 'IST',
        weekDayTimes: [],
        excludedTimes: [],
        holidays: [],
      })
      expect(out).toEqual({
        name: 'IN',
        description: 'desc',
        whType: 'custom',
        timeZone: 'IST',
        weekHoursList: [],
        excludedTimes: [],
        holidays: [],
      })
    })

    it('filters disabled weekDayTimes (only enabled rows are sent)', () => {
      const out = transformBusinessHourForServer({
        weekDayTimes: [
          { day: 'Monday', enabled: false, fromTime: '09:00', toTime: '17:00' },
          { day: 'Tuesday', enabled: true, fromTime: '09:00', toTime: '17:00', breakTimes: [] },
        ],
        holidays: [],
      })
      expect(out.weekHoursList).toHaveLength(1)
      expect(out.weekHoursList[0].dayOfWeek).toBe('TUESDAY')
    })

    it('serialises weekDayTimes (uppercase day, hour/min ints, break-times)', () => {
      const out = transformBusinessHourForServer({
        weekDayTimes: [
          {
            id: 11,
            enabled: true,
            day: 'Wednesday',
            fromTime: '09:30',
            toTime: '18:15',
            breakTimes: [{ fromTime: '13:00', toTime: '13:30' }],
          },
        ],
        holidays: [],
      })
      expect(out.weekHoursList[0]).toMatchObject({
        id: 11,
        startHour: 9,
        startMin: 30,
        endHour: 18,
        endMin: 15,
        dayOfWeek: 'WEDNESDAY',
        breakTimes: [{ startHour: 13, startMin: 0, endHour: 13, endMin: 30 }],
      })
    })

    it('serialises excludedTimes (uppercase day, name remap)', () => {
      const out = transformBusinessHourForServer({
        excludedTimes: [{ id: 7, name: 'Holi Off', dayNumber: 'second', day: 'Friday' }],
        holidays: [],
      })
      expect(out.excludedTimes).toEqual([
        { id: 7, excludedTimeName: 'Holi Off', weekOfMonth: 'second', dayOfWeek: 'FRIDAY' },
      ])
    })

    it('serialises holidays (isRecurringHoliday → reCurringHoliday)', () => {
      const out = transformBusinessHourForServer({
        holidays: [
          { id: 3, name: 'NY', month: 1, day: 1, year: 2025, isRecurringHoliday: true },
          { name: 'Xmas', month: 12, day: 25, year: 0, isRecurringHoliday: true },
        ],
      })
      expect(out.holidays).toEqual([
        { id: 3, name: 'NY', month: 1, day: 1, year: 2025, reCurringHoliday: true },
        { name: 'Xmas', month: 12, day: 25, year: 0, reCurringHoliday: true },
      ])
    })

    it('defaults weekDayTimes/excludedTimes when undefined on the input', () => {
      const out = transformBusinessHourForServer({ holidays: [] })
      expect(out.weekHoursList).toEqual([])
      expect(out.excludedTimes).toEqual([])
    })
  })

  // ── Round-trip (cross-validation) ──
  describe('round-trip server → client → server', () => {
    it('preserves the core scalar fields', () => {
      const server = {
        id: 1,
        name: 'IN',
        description: 'd',
        whType: 'custom',
        timeZone: 'IST',
        weekHoursList: [],
        excludedTimes: [],
        holidays: [],
        updatebleOob: true,
      }
      const client = transformBusinessHour(server)
      const back = transformBusinessHourForServer(client)
      expect(back).toMatchObject({
        name: 'IN',
        description: 'd',
        whType: 'custom',
        timeZone: 'IST',
      })
    })
  })
})
