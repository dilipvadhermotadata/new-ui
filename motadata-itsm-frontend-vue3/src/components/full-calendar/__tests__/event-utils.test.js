import { describe, it, expect, vi } from 'vitest'

vi.mock('moment', () => {
  const m = {
    unix: vi.fn().mockReturnThis(),
    utc: vi.fn().mockReturnThis(),
    endOf: vi.fn().mockReturnThis(),
  }
  m.unix.mockReturnValue({ ...m, unix: () => 1000 })
  const moment = vi.fn(() => m)
  moment.unix = vi.fn(() => m)
  return { default: moment }
})

import { createEventId, INITIAL_EVENTS, RESOURCES, initialEventAdapter } from '../event-utils'

describe('full-calendar/event-utils', () => {
  it('createEventId returns incrementing string ids', () => {
    const id1 = createEventId()
    const id2 = createEventId()
    expect(typeof id1).toBe('string')
    expect(parseInt(id2)).toBeGreaterThan(parseInt(id1))
  })

  it('INITIAL_EVENTS is an array with events', () => {
    expect(Array.isArray(INITIAL_EVENTS)).toBe(true)
    expect(INITIAL_EVENTS.length).toBe(3)
    expect(INITIAL_EVENTS[0]).toHaveProperty('title')
    expect(INITIAL_EVENTS[0]).toHaveProperty('start')
  })

  it('RESOURCES is an array', () => {
    expect(Array.isArray(RESOURCES)).toBe(true)
    expect(RESOURCES.length).toBe(2)
  })

  it('initialEventAdapter transforms items', () => {
    const items = [
      { id: 1, name: 'Event', subject: 'Sub', startDate: 1000000, endDate: 2000000, backgroundColor: '#fff' },
    ]
    const result = initialEventAdapter(items)
    expect(result).toHaveLength(1)
    expect(result[0].title).toBe('Event: Sub')
    expect(result[0].allDay).toBe(false)
    expect(result[0].extendedProps).toHaveProperty('id')
  })
})
