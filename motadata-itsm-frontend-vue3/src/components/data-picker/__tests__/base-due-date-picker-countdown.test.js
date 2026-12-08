import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

// base-due-date-picker.test.js covers rendering; the overdue / counter-stopped
// states, the colour mapping, the live refresh interval and the bus listener
// are unreached.

const busOn = vi.hoisted(() => vi.fn())
const busOff = vi.hoisted(() => vi.fn())
const statusState = vi.hoisted(() => ({ store: null }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, a) => (a?.prefix ? `${k}:${a.prefix}` : k), tc: (k) => k }),
}))
vi.mock('@/utils/emitter', () => ({ default: { on: busOn, off: busOff } }))
vi.mock('@/filters/duration', () => ({ default: (v, d, h) => `dur:${v}:${d}:${h}` }))
vi.mock('@/state/status', async () => {
  const { ref } = await import('vue')
  statusState.store = { requestStatus: ref([{ key: 5, text: 'Pending Approval' }]) }
  return { useStatusComputed: () => statusState.store }
})

import DueDatePicker from '../_base-due-date-picker.vue'

const st = (w) => w.vm.$.setupState
const NOW = 1700000000000

const factory = (props = {}) =>
  shallowMount(DueDatePicker, {
    props: { modelValue: 0, moduleName: 'request', ...props },
  })

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})

afterEach(() => vi.useRealTimers())

describe('FlotoDueDatePicker — overdue state', () => {
  it('is not overdue when the due date is still ahead', () => {
    expect(st(factory({ modelValue: NOW + 60000 })).isOverDue).toBe(false)
  })

  it('is overdue once the due date has passed', () => {
    expect(st(factory({ modelValue: NOW - 60000 })).isOverDue).toBe(true)
  })

  it('is not overdue when no due date is set', () => {
    expect(st(factory({ modelValue: 0 })).isOverDue).toBe(false)
  })

  // A negative value is the marker for a stopped SLA counter, not a past date.
  it('is not overdue while the counter is stopped', () => {
    expect(st(factory({ modelValue: -NOW })).isOverDue).toBe(false)
  })

  it('reports a stopped counter for a negative value', () => {
    expect(st(factory({ modelValue: -NOW })).isCouterStopped).toBe(true)
  })

  it('reports a running counter for a positive value', () => {
    expect(st(factory({ modelValue: NOW + 1000 })).isCouterStopped).toBe(false)
  })
})

describe('FlotoDueDatePicker — colour', () => {
  it('is green while the due date is ahead', () => {
    expect(st(factory({ modelValue: NOW + 60000 })).dueColorVar).toBe('var(--secondary-green)')
  })

  it('is red once overdue', () => {
    expect(st(factory({ modelValue: NOW - 60000 })).dueColorVar).toBe('var(--secondary-red)')
  })

  // A stopped counter outranks overdue — the SLA is paused, not breached.
  it('is orange while the counter is stopped, even if the date has passed', () => {
    expect(st(factory({ modelValue: -1 })).dueColorVar).toBe('var(--secondary-orange)')
  })
})

describe('FlotoDueDatePicker — remaining time', () => {
  it('is zero when no due date is set', () => {
    expect(st(factory({ modelValue: 0 })).diff).toBe(0)
  })

  it('is positive while the due date is ahead', () => {
    expect(st(factory({ modelValue: NOW + 60000 })).diff).toBeGreaterThan(0)
  })

  it('is negative once the due date has passed', () => {
    expect(st(factory({ modelValue: NOW - 60000 })).diff).toBeLessThan(0)
  })

  it('measures from the absolute value, so a stopped counter still has a span', () => {
    expect(st(factory({ modelValue: -(NOW + 60000) })).diff).toBeGreaterThan(0)
  })

  it('prefers a difference the caller already computed', () => {
    expect(st(factory({ modelValue: NOW, calculatedDiff: 12345 })).diff).toBe(12345)
  })

  it('still reports zero for no due date even with a supplied difference', () => {
    expect(st(factory({ modelValue: 0, calculatedDiff: 12345 })).diff).toBe(0)
  })

  it('recalculates when the due date changes', async () => {
    const w = factory({ modelValue: NOW + 60000 })
    const before = st(w).diff
    await w.setProps({ modelValue: NOW + 600000 })
    expect(st(w).diff).toBeGreaterThan(before)
  })

  it('formats a duration through the shared filter', () => {
    const w = factory({ modelValue: NOW })
    expect(st(w).formatDuration(1000, '--', true)).toBe('dur:1000:--:true')
  })
})

describe('FlotoDueDatePicker — pending status', () => {
  it('names the status the ticket is waiting in', () => {
    expect(st(factory({ modelValue: -1, statusId: 5 })).penddingInStatus).toBe('Pending Approval')
  })

  it('names nothing for an unknown status', () => {
    expect(st(factory({ modelValue: -1, statusId: 99 })).penddingInStatus).toBeUndefined()
  })

  it('names nothing when the module has no status list', () => {
    const w = factory({ modelValue: -1, statusId: 5, moduleName: 'unknown_module' })
    expect(st(w).penddingInStatus).toBeUndefined()
  })
})

describe('FlotoDueDatePicker — the date picker', () => {
  it('starts closed', () => {
    expect(st(factory({ modelValue: NOW })).isDatepickerOpen).toBe(false)
  })

  it('opens and closes on toggle', () => {
    const w = factory({ modelValue: NOW })
    st(w).toggleDatepicker()
    expect(st(w).isDatepickerOpen).toBe(true)
    st(w).toggleDatepicker()
    expect(st(w).isDatepickerOpen).toBe(false)
  })

  it('stays shut while disabled', () => {
    const w = factory({ modelValue: NOW, disabled: true })
    st(w).toggleDatepicker()
    expect(st(w).isDatepickerOpen).toBe(false)
  })

  it('stops the click reaching the row behind it', () => {
    const w = factory({ modelValue: NOW })
    const event = { stopPropagation: vi.fn() }
    st(w).toggleDatepicker(event)
    expect(event.stopPropagation).toHaveBeenCalled()
  })

  it('opens without an event object', () => {
    const w = factory({ modelValue: NOW })
    expect(() => st(w).toggleDatepicker()).not.toThrow()
  })

  it('emits the chosen date and closes', () => {
    const w = factory({ modelValue: NOW })
    st(w).toggleDatepicker()
    st(w).handleDateChange(NOW + 5000)
    expect(w.emitted('update:modelValue')[0]).toEqual([NOW + 5000])
    expect(w.emitted('selected')[0]).toEqual([NOW + 5000])
    expect(st(w).isDatepickerOpen).toBe(false)
  })
})

describe('FlotoDueDatePicker — staying current', () => {
  it('listens for the shared age-refresh signal', () => {
    factory({ modelValue: NOW })
    expect(busOn).toHaveBeenCalledWith('refresh-age', expect.any(Function))
  })

  it('recalculates when that signal fires', () => {
    const w = factory({ modelValue: NOW + 600000 })
    const before = st(w).diff
    vi.setSystemTime(NOW + 60000)
    busOn.mock.calls[0][1]()
    expect(st(w).diff).toBeLessThan(before)
  })

  // Only the dropdown form is long-lived enough to be worth a ticking timer.
  it('ticks every minute in dropdown mode', () => {
    const w = factory({ modelValue: NOW + 600000, asDropdown: true })
    const before = st(w).diff
    vi.setSystemTime(NOW + 60000)
    vi.advanceTimersByTime(60000)
    expect(st(w).diff).toBeLessThan(before)
  })

  it('does not tick in the inline form', () => {
    const w = factory({ modelValue: NOW + 600000 })
    const before = st(w).diff
    vi.setSystemTime(NOW + 60000)
    vi.advanceTimersByTime(120000)
    expect(st(w).diff).toBe(before)
  })

  it('stops listening when unmounted', () => {
    const w = factory({ modelValue: NOW })
    w.unmount()
    expect(busOff).toHaveBeenCalledWith('refresh-age')
  })

  it('stops ticking when unmounted', () => {
    const w = factory({ modelValue: NOW + 600000, asDropdown: true })
    w.unmount()
    const after = st(w).diff
    vi.setSystemTime(NOW + 300000)
    vi.advanceTimersByTime(180000)
    expect(st(w).diff).toBe(after)
  })

  it('unmounts cleanly when no timer was started', () => {
    const w = factory({ modelValue: NOW })
    expect(() => w.unmount()).not.toThrow()
  })
})
