import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ref, effectScope } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', PROBLEM: 'problem', CHANGE: 'change', RELEASE: 'release' },
}))

const work = {}
const getWorkApi = vi.fn(() => Promise.resolve(work))
vi.mock('@/components/conversation/api', () => ({
  getWorkApi: (...args) => getWorkApi(...args),
}))

import { useChangeCalendarEvents } from '@/modules/ticket/composables/useChangeCalendarEvents'
import { clearTicketWorkCache } from '@/modules/ticket/composables/useTicketWork'

function consumer(fn) {
  const scope = effectScope()
  return scope.run(fn)
}

const RESOURCE = {
  id: 1,
  startDate: 1780000000000,
  endDate: 1781000000000,
  rollOutDateStartTime: 1780500000000,
  rollOutDateEndTime: 1780600000000,
}

describe('useChangeCalendarEvents', () => {
  beforeEach(() => {
    getWorkApi.mockClear()
    work.impact = undefined
    work.rolloutPlan = undefined
    clearTicketWorkCache()
  })

  it('emits the shape the calendar card renders', () => {
    const { events } = consumer(() => useChangeCalendarEvents(ref(RESOURCE), 'change'))
    expect(events.value[0]).toMatchObject({
      id: '1-cs-s',
      start: RESOURCE.startDate,
      group: 'Change Schedule',
      label: 'Scheduled start',
    })
    // Theme token, not the reference's literal hex — the card renders in both themes.
    expect(events.value[0].color).toMatch(/^var\(--/)
  })

  it('covers the schedule and planned-rollout windows', () => {
    const { events } = consumer(() => useChangeCalendarEvents(ref(RESOURCE), 'change'))
    expect(events.value.map((e) => e.label)).toEqual([
      'Scheduled start',
      'Scheduled end',
      'Rollout start',
      'Rollout end',
    ])
  })

  it('gives the schedule and rollout groups distinct colours', () => {
    const { events } = consumer(() => useChangeCalendarEvents(ref(RESOURCE), 'change'))
    const byGroup = Object.fromEntries(events.value.map((e) => [e.group, e.color]))
    expect(byGroup['Change Schedule']).not.toBe(byGroup['Planned Rollout'])
  })

  // A down-time window has to mark both the day it opens and the day it closes,
  // so each entry contributes two events — that is what puts a dot on both ends
  // in the month grid.
  it('marks both ends of every down-time window', () => {
    const { events } = consumer(() =>
      useChangeCalendarEvents(
        ref({
          ...RESOURCE,
          downTimeSchedule: [
            { startTime: 1780700000000, endTime: 1780800000000, description: 'Failover' },
            { startTime: 1780900000000, endTime: 1780950000000, description: '' },
          ],
        }),
        'change'
      )
    )
    const downTime = events.value.filter((e) => e.group === 'Down Time')
    expect(downTime.map((e) => e.label)).toEqual([
      'Downtime start',
      'Downtime end',
      'Downtime start',
      'Downtime end',
    ])
    expect(downTime[0]).toMatchObject({
      id: '1-dt-0-s',
      start: 1780700000000,
      description: 'Failover',
    })
    expect(downTime[1]).toMatchObject({ id: '1-dt-0-e', start: 1780800000000 })
    // Ids stay unique across entries, or the calendar's v-for collides.
    expect(new Set(downTime.map((e) => e.id)).size).toBe(4)
  })

  it('gives down time its own colour, distinct from the other groups', () => {
    const { events } = consumer(() =>
      useChangeCalendarEvents(
        ref({ ...RESOURCE, downTimeSchedule: [{ startTime: 1780700000000 }] }),
        'change'
      )
    )
    const byGroup = Object.fromEntries(events.value.map((e) => [e.group, e.color]))
    expect(byGroup['Down Time']).toMatch(/^var\(--/)
    expect(byGroup['Down Time']).not.toBe(byGroup['Change Schedule'])
    expect(byGroup['Down Time']).not.toBe(byGroup['Planned Rollout'])
  })

  it('skips a half-filled down-time window rather than dropping a 1970 marker', () => {
    const { events } = consumer(() =>
      useChangeCalendarEvents(
        ref({ id: 4, downTimeSchedule: [{ startTime: 1780700000000, endTime: 0 }] }),
        'change'
      )
    )
    expect(events.value.map((e) => e.label)).toEqual(['Downtime start'])
  })

  it('skips the dates the ticket has not set', () => {
    const { events } = consumer(() =>
      useChangeCalendarEvents(ref({ id: 2, startDate: RESOURCE.startDate }), 'change')
    )
    expect(events.value).toHaveLength(1)
  })

  it('normalises a signed epoch', () => {
    const { events } = consumer(() =>
      useChangeCalendarEvents(ref({ id: 3, startDate: -RESOURCE.startDate }), 'change')
    )
    expect(events.value[0].start).toBe(RESOURCE.startDate)
  })

  it('names the group and card per module', () => {
    const change = consumer(() => useChangeCalendarEvents(ref(RESOURCE), 'change'))
    expect(change.title.value).toBe('Change Calendar')
    expect(change.events.value[0].group).toBe('Change Schedule')

    const release = consumer(() => useChangeCalendarEvents(ref(RESOURCE), 'release'))
    expect(release.title.value).toBe('Release Calendar')
    expect(release.events.value[0].group).toBe('Release Schedule')
  })

  it('strips markup out of the work text used as the description', async () => {
    work.impact = { text: '<p>Two <b>sites</b> offline</p>' }
    const { events } = consumer(() => useChangeCalendarEvents(ref(RESOURCE), 'change'))
    await flushPromises()
    expect(events.value[0].description).toBe('Two sites offline')
  })

  it('does not fetch work for a module without a calendar', () => {
    consumer(() => useChangeCalendarEvents(ref(RESOURCE), 'request'))
    expect(getWorkApi).not.toHaveBeenCalled()
  })
})
