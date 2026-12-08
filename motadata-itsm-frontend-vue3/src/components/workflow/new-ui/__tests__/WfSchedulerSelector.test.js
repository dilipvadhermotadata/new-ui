import { describe, it, expect, vi } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WfSchedulerSelector from '../WfSchedulerSelector.vue'

// 10:45 local time — hour/minute assertions below depend on it.
const TS_1045 = new Date('2026-07-20T10:45:00').getTime()

const mount = (modelValue = {}) =>
  shallowMountWithPlugins(WfSchedulerSelector, { props: { modelValue } })
const setup = (w) => w.vm.$.setupState
const lastPayload = (w) => w.emitted('update:modelValue').at(-1)[0]

// Payload contract (mirrors the Vue 2 schedule inputs): EVERY frequency stores the
// time-of-day in `recurringHour` + `recurringStartMinute` — there is no `recurringMinute`
// field anywhere in Vue 2. Switching frequency does NOT prune the previous frequency's
// keys; Vue 2 mutates one shared object and only swaps which inputs render. Both facts are
// asserted here so a future "cleanup" can't silently change the persisted shape.
describe('WfSchedulerSelector payload contract', () => {
  it('daily writes recurringHour + recurringStartMinute (NOT recurringMinute)', () => {
    const w = mount({ frequency: 'daily' })
    setup(w).startAt = TS_1045
    const p = lastPayload(w)
    expect(p.recurringHour).toBe(10)
    expect(p.recurringStartMinute).toBe(45)
    expect(p).not.toHaveProperty('recurringMinute')
  })

  it('weekly writes recurringStartMinute (NOT recurringMinute)', () => {
    const w = mount({ frequency: 'weekly' })
    setup(w).startAt = TS_1045
    const p = lastPayload(w)
    expect(p.recurringHour).toBe(10)
    expect(p.recurringStartMinute).toBe(45)
    expect(p).not.toHaveProperty('recurringMinute')
  })

  it('switching weekly → daily keeps the shared time fields', () => {
    const w = mount({
      frequency: 'weekly',
      startAt: TS_1045,
      recurringHour: 10,
      recurringStartMinute: 45,
      recurringDay: [1, 3],
    })
    setup(w).frequency = 'daily'
    const p = lastPayload(w)
    expect(p.frequency).toBe('daily')
    // Same key across frequencies, so there is nothing to migrate.
    expect(p.recurringStartMinute).toBe(45)
    // recurringDay survives — Vue 2 did not prune it either.
    expect(p.recurringDay).toEqual([1, 3])
  })

  it('switching monthly → cron swaps frequency and leaves the monthly fields in place', () => {
    const w = mount({
      frequency: 'monthly',
      startAt: TS_1045,
      monthlyScheduleType: 'day_of_month',
      recurringDate: 15,
      recurringMonth: 2,
      dayOfWeek: 1,
      weekOfMonth: 2,
      recurringHour: 10,
      recurringStartMinute: 45,
    })
    setup(w).frequency = 'cron'
    const p = lastPayload(w)
    expect(p.frequency).toBe('cron')
    // Monthly keys persist: the backend reads only the fields the active frequency
    // declares, so stale siblings are inert — matching Vue 2.
    expect(p.monthlyScheduleType).toBe('day_of_month')
    expect(p.recurringDate).toBe(15)
    expect(p.recurringStartMinute).toBe(45)
  })

  it('switching Recurring → One-Time sets frequency "once" and keeps startAt', () => {
    const w = mount({
      frequency: 'weekly',
      startAt: TS_1045,
      recurringDay: [1],
      recurringHour: 10,
      recurringStartMinute: 45,
    })
    setup(w).scheduleType = 'one_time'
    const p = lastPayload(w)
    expect(p.frequency).toBe('once')
    // startAt survives — One-Time still needs it.
    expect(p.startAt).toBe(TS_1045)
    // Recurring keys survive the switch, same as every other frequency change.
    expect(p.recurringDay).toEqual([1])
  })

  it('seeds frequency "once" on mount when missing (publish contract)', () => {
    const w = mount({})
    expect(lastPayload(w).frequency).toBe('once')
  })
})
