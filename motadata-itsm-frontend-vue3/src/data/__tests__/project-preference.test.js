import { describe, it, expect, vi } from 'vitest'

vi.mock('moment', () => {
  const mockMoment = vi.fn((val, format) => ({
    format: vi.fn((fmt) => {
      if (fmt === 'hh:mm A') {
        // Simple mock: return formatted time
        return val || '12:00 AM'
      }
      if (fmt === 'HH') return '09'
      if (fmt === 'mm') return '30'
      return val
    }),
    locale: vi.fn().mockReturnThis(),
    valueOf: vi.fn(() => 1704067200000),
  }))
  mockMoment.default = mockMoment
  return { default: mockMoment }
})

vi.mock('lodash/capitalize', () => ({
  default: vi.fn((s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '')),
}))

import {
  transformProjectConfig,
  transformProjectConfigForServer,
} from '../project-preference'

describe('project-preference', () => {
  describe('transformProjectConfig', () => {
    it('transforms with weekHoursList', () => {
      const input = {
        id: 1,
        weekHoursList: [
          {
            id: 10,
            startHour: 9,
            startMin: 0,
            endHour: 17,
            endMin: 0,
            dayOfWeek: 'MONDAY',
          },
        ],
        updatebleOob: true,
      }
      const result = transformProjectConfig(input)
      expect(result.id).toBe(1)
      expect(result.canEdit).toBe(true)
      expect(result.weekDayTimes).toHaveLength(1)
      expect(result.weekDayTimes[0].id).toBe(10)
      expect(result.weekDayTimes[0].enabled).toBe(true)
      expect(result.weekDayTimes[0].day).toBe('Monday')
    })

    it('defaults weekHoursList to empty array', () => {
      const input = { id: 2, updatebleOob: false }
      const result = transformProjectConfig(input)
      expect(result.weekDayTimes).toEqual([])
    })
  })

  describe('transformProjectConfigForServer', () => {
    it('transforms enabled weekDayTimes for server', () => {
      const input = {
        weekDayTimes: [
          {
            id: 10,
            enabled: true,
            fromTime: '09:00 AM',
            toTime: '05:00 PM',
            day: 'Monday',
          },
          {
            enabled: false,
            fromTime: '09:00 AM',
            toTime: '05:00 PM',
            day: 'Tuesday',
          },
        ],
      }
      const result = transformProjectConfigForServer(input)
      // Only enabled entries are included
      expect(result.weekHoursList).toHaveLength(1)
      expect(result.weekHoursList[0].dayOfWeek).toBe('MONDAY')
      expect(result.weekHoursList[0].id).toBe(10)
    })

    it('excludes id when not present', () => {
      const input = {
        weekDayTimes: [
          {
            enabled: true,
            fromTime: '09:00 AM',
            toTime: '05:00 PM',
            day: 'Monday',
          },
        ],
      }
      const result = transformProjectConfigForServer(input)
      expect(result.weekHoursList[0]).not.toHaveProperty('id')
    })

    it('handles empty weekDayTimes', () => {
      const result = transformProjectConfigForServer({})
      expect(result.weekHoursList).toEqual([])
    })
  })
})
