import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

// base-daytime-picker.test.js covers rendering. This file covers the value
// conversion: picking a display unit, clamping per unit, and the millisecond
// round trip.

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import DaytimePicker from '../_base-daytime-picker.vue'

const MIN = 60000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

const st = (w) => w.vm.$.setupState

const factory = async (props = {}) => {
  const w = shallowMount(DaytimePicker, { props })
  await flushPromises()
  return w
}

beforeEach(() => vi.clearAllMocks())

describe('FlotoDaytimePicker — choosing a display unit', () => {
  it.each([
    [30 * MIN, 30, 'minutes'],
    [5 * HOUR, 5, 'hours'],
    [3 * DAY, 3, 'days'],
  ])('shows %sms as %s %s', async (ms, expected, unit) => {
    const w = await factory({ modelValue: ms })
    expect(st(w).textValue).toBe(expected)
    expect(st(w).currentType).toBe(unit)
  })

  // The hierarchy runs largest-first, so a value that divides evenly into days
  // is shown in days rather than the equivalent hours.
  it('prefers the largest unit that divides evenly', async () => {
    const w = await factory({ modelValue: 48 * HOUR })
    expect(st(w).currentType).toBe('days')
    expect(st(w).textValue).toBe(2)
  })

  it('falls back to a smaller unit when the value does not divide evenly', async () => {
    const w = await factory({ modelValue: 90 * MIN })
    expect(st(w).currentType).toBe('minutes')
    expect(st(w).textValue).toBe(90)
  })

  it('shows nothing for a zero duration', async () => {
    expect(st(await factory({ modelValue: 0 })).textValue).toBeUndefined()
  })

  it('treats a negative duration as empty', async () => {
    expect(st(await factory({ modelValue: -5 })).textValue).toBeUndefined()
  })

  // DEAD CODE: currentValue reads `modelValue !== undefined ? modelValue : value`,
  // but modelValue is declared `default: 0` — so it is never undefined and the
  // legacy `value` prop can never be reached. Pinned so a fix to the default
  // (or removal of the prop) turns this red on purpose.
  it('never reaches the legacy value prop, because modelValue defaults to 0', async () => {
    const w = await factory({ value: 2 * HOUR, modelValue: undefined })
    expect(st(w).currentValue).toBe(0)
    expect(st(w).textValue).toBeUndefined()
  })
})

describe('FlotoDaytimePicker — restricted units', () => {
  it('starts on the first allowed unit', async () => {
    expect(st(await factory({ allowedUnits: ['days', 'hours'] })).currentType).toBe('days')
  })

  it('offers only the allowed units', async () => {
    const w = await factory({ allowedUnits: ['hours', 'days'] })
    expect(st(w).durationOptions.map((o) => o.value)).toEqual(['hours', 'days'])
  })

  it('offers every unit when none are restricted', async () => {
    const w = await factory()
    expect(st(w).durationOptions.map((o) => o.value)).toEqual([
      'minutes',
      'hours',
      'days',
      'months',
    ])
  })

  it('skips a disallowed unit when choosing how to display a value', async () => {
    // 2 days would normally show as days; restricted to hours it shows 48
    const w = await factory({ modelValue: 2 * DAY, allowedUnits: ['hours'] })
    expect(st(w).currentType).toBe('hours')
    expect(st(w).textValue).toBe(48)
  })

  it('falls back to minutes when nothing divides evenly and minutes is allowed', async () => {
    const w = await factory({ modelValue: 90 * MIN, allowedUnits: ['minutes', 'days'] })
    expect(st(w).currentType).toBe('minutes')
  })

  it('falls back to hours when minutes is not allowed', async () => {
    const w = await factory({ modelValue: 90 * MIN, allowedUnits: ['hours', 'days'] })
    expect(st(w).currentType).toBe('hours')
  })

  it('falls back to the last allowed unit when neither minutes nor hours is offered', async () => {
    const w = await factory({ modelValue: 90 * MIN, allowedUnits: ['months', 'days'] })
    expect(st(w).currentType).toBe('days')
  })
})

describe('FlotoDaytimePicker — per-unit ceilings', () => {
  it.each([
    ['minutes', 43200],
    ['hours', 720],
    ['days', 365],
    ['months', 12],
  ])('caps %s at %s', async (unit, max) => {
    const w = await factory({ allowedUnits: [unit] })
    expect(st(w).maxValue).toBe(max)
  })

  it('honours a caller-supplied day ceiling', async () => {
    const w = await factory({ allowedUnits: ['days'], maxDays: 30 })
    expect(st(w).maxValue).toBe(30)
  })

  it('has no ceiling for an unrecognised unit', async () => {
    const w = await factory()
    st(w).currentType = 'weeks'
    await nextTick()
    expect(st(w).maxValue).toBeUndefined()
  })

  it('clamps a value that exceeds the new unit ceiling', async () => {
    const w = await factory({ modelValue: 500 * MIN, allowedUnits: ['minutes', 'months'] })
    st(w).textValue = 500
    st(w).setTimeUnit('months')
    await flushPromises()
    expect(st(w).textValue).toBe(12)
  })

  it('leaves a value inside the ceiling alone', async () => {
    const w = await factory({ allowedUnits: ['minutes', 'hours'] })
    st(w).textValue = 5
    st(w).setTimeUnit('hours')
    await flushPromises()
    expect(st(w).textValue).toBe(5)
  })
})

describe('FlotoDaytimePicker — emitting milliseconds', () => {
  it.each([
    ['minutes', 30, 30 * MIN],
    ['hours', 2, 2 * HOUR],
    ['days', 1, DAY],
  ])('converts %s back to milliseconds', async (unit, entered, expected) => {
    const w = await factory({ allowedUnits: [unit] })
    st(w).textValue = entered
    await flushPromises()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([expected])
    expect(w.emitted('change').at(-1)).toEqual([expected])
  })

  it('emits zero for an emptied field', async () => {
    const w = await factory({ modelValue: HOUR })
    st(w).textValue = ''
    await flushPromises()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([0])
  })

  it('emits zero for a non-numeric entry', async () => {
    const w = await factory({ modelValue: HOUR })
    st(w).textValue = 'abc'
    await flushPromises()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([0])
  })

  it('emits zero when the field is set to zero', async () => {
    const w = await factory({ modelValue: HOUR })
    st(w).textValue = 0
    await flushPromises()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([0])
  })

  it('re-emits in the new unit when the unit changes', async () => {
    const w = await factory({ allowedUnits: ['hours', 'days'] })
    st(w).textValue = 2
    await flushPromises()
    st(w).setTimeUnit('days')
    await flushPromises()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([2 * DAY])
  })

  it('reports a unit change upward', async () => {
    const w = await factory()
    st(w).handleTimeUnitChange('days')
    await flushPromises()
    expect(w.emitted('timeUnit')[0]).toEqual(['days'])
  })

  // Re-entering the same duration must not restart the conversion, or typing
  // "90" in minutes would flip the field to hours mid-edit.
  it('does not re-convert when the incoming value already matches the field', async () => {
    const w = await factory({ allowedUnits: ['minutes'] })
    st(w).textValue = 90
    await flushPromises()
    await w.setProps({ modelValue: 90 * MIN })
    await flushPromises()
    expect(st(w).textValue).toBe(90)
    expect(st(w).currentType).toBe('minutes')
  })

  it('re-converts when the incoming value genuinely differs', async () => {
    const w = await factory({ modelValue: HOUR })
    await w.setProps({ modelValue: 3 * DAY })
    await flushPromises()
    expect(st(w).textValue).toBe(3)
    expect(st(w).currentType).toBe('days')
  })
})

describe('FlotoDaytimePicker — description', () => {
  // the description is built in onUpdated, so it needs a real re-render
  it('describes the current duration for the trigger', async () => {
    const w = await factory({ allowedUnits: ['hours'] })
    await w.setProps({ modelValue: 2 * HOUR })
    await flushPromises()
    expect(st(w).timeUnit).toBe('2 hours')
  })

  it('announces the description upward', async () => {
    const w = await factory({ allowedUnits: ['hours'] })
    await w.setProps({ modelValue: 2 * HOUR })
    await flushPromises()
    expect(w.emitted('descriptionValue').at(-1)).toEqual(['2 hours'])
  })
})

describe('FlotoDaytimePicker — formatedValue', () => {
  it.each([
    [5, 5],
    ['5', 5],
    [0, 0],
    [-1, 0],
    [undefined, 0],
    [null, 0],
  ])('normalises %s to %s', async (input, expected) => {
    expect(st(await factory()).formatedValue(input)).toBe(expected)
  })
})
