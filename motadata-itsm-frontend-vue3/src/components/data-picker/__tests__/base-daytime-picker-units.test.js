import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, h } from 'vue'
import Moment from 'moment'

// base-daytime-picker-conversion.test.js covers the common conversions. The
// remaining gaps are the unit ceilings, the restricted-unit fallbacks, the
// legacy `value` prop and the locked single-unit dropdown.

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import DaytimePicker from '../_base-daytime-picker.vue'

const MInputNumber = {
  name: 'MInputNumber',
  props: {
    value: null,
    min: Number,
    max: Number,
    disabled: Boolean,
    precision: Number,
    placeholder: String,
  },
  emits: ['update:value'],
  template: '<input class="num" :value="value" />',
}
const MSelect = {
  name: 'MSelect',
  props: { value: null, options: null, disabled: Boolean, placeholder: String },
  emits: ['update:value', 'change'],
  template: '<div class="unit-select" />',
}

const stubs = {
  MInputNumber,
  MSelect,
  MInputGroup: { name: 'MInputGroup', template: '<div class="group"><slot /></div>' },
  FlotoForm: {
    name: 'FlotoForm',
    setup(_, { slots }) {
      return () => h('form', { class: 'form' }, [slots.default?.(), slots.submit?.()])
    },
  },
}

const st = (w) => w.vm.$.setupState
const MIN = 60000
const HOUR = 3600000
const DAY = 86400000

const factory = (props = {}) => mount(DaytimePicker, { props, global: { stubs } })

beforeEach(() => vi.clearAllMocks())

describe('FlotoDaytimePicker — the biggest whole unit that fits', () => {
  it('shows a whole number of months', () => {
    const w = factory({ modelValue: Moment.duration(2, 'months').asMilliseconds() })
    expect(st(w).currentType).toBe('months')
    expect(st(w).textValue).toBe(2)
  })

  it('shows a whole number of days', () => {
    const w = factory({ modelValue: 3 * DAY })
    expect(st(w).currentType).toBe('days')
    expect(st(w).textValue).toBe(3)
  })

  it('shows a whole number of hours', () => {
    const w = factory({ modelValue: 5 * HOUR })
    expect(st(w).currentType).toBe('hours')
    expect(st(w).textValue).toBe(5)
  })

  it('falls to minutes for anything smaller', () => {
    const w = factory({ modelValue: 90 * MIN })
    expect(st(w).currentType).toBe('minutes')
    expect(st(w).textValue).toBe(90)
  })

  it('shows nothing for an empty duration', () => {
    expect(st(factory({ modelValue: 0 })).textValue).toBeUndefined()
  })

  it('treats a negative duration as empty', () => {
    expect(st(factory()).formatedValue(-5)).toBe(0)
  })

  // BUG: the legacy `value` prop is dead. `modelValue` declares `default: 0`,
  // so it is never undefined and the `props.modelValue !== undefined` fallback
  // never yields to `value` — a caller predating v-model silently gets 0.
  // Fix: drop the default on modelValue, or drop the dead `value` prop.
  it('ignores the legacy value prop', () => {
    const w = factory({ value: 2 * HOUR, modelValue: undefined })
    expect(st(w).textValue).toBeUndefined()
  })

  it('prefers the model value when both are given', () => {
    const w = factory({ value: 2 * HOUR, modelValue: 3 * HOUR })
    expect(st(w).textValue).toBe(3)
  })
})

describe('FlotoDaytimePicker — when only some units are allowed', () => {
  it('skips a unit the caller did not allow', () => {
    const w = factory({ modelValue: 3 * DAY, allowedUnits: ['hours', 'minutes'] })
    expect(st(w).currentType).toBe('hours')
    expect(st(w).textValue).toBe(72)
  })

  it('falls back to minutes when the duration fits no allowed unit', () => {
    const w = factory({ modelValue: 90 * MIN, allowedUnits: ['minutes', 'days'] })
    expect(st(w).currentType).toBe('minutes')
    expect(st(w).textValue).toBe(90)
  })

  it('falls back to hours when minutes are not allowed', () => {
    const w = factory({ modelValue: 90 * MIN, allowedUnits: ['hours', 'days'] })
    expect(st(w).currentType).toBe('hours')
    expect(st(w).textValue).toBe(2)
  })

  // With neither minutes nor hours on offer, the last allowed unit is the
  // finest granularity available.
  it('falls back to the last allowed unit when neither is available', () => {
    const w = factory({ modelValue: 45 * DAY, allowedUnits: ['months', 'days'] })
    expect(st(w).currentType).toBe('days')
    expect(st(w).textValue).toBe(45)
  })

  it('offers only the allowed units, in the canonical order', () => {
    const w = factory({ allowedUnits: ['days', 'minutes'] })
    expect(st(w).durationOptions.map((o) => o.value)).toEqual(['minutes', 'days'])
  })

  it('offers every unit when nothing is restricted', () => {
    const w = factory()
    expect(st(w).durationOptions.map((o) => o.value)).toEqual([
      'minutes',
      'hours',
      'days',
      'months',
    ])
  })

  it('starts on the first allowed unit', () => {
    expect(st(factory({ allowedUnits: ['days', 'hours'] })).currentType).toBe('days')
  })

  it('starts on hours when nothing is restricted', () => {
    expect(st(factory()).currentType).toBe('hours')
  })
})

describe('FlotoDaytimePicker — the ceiling on each unit', () => {
  it('allows up to a month of hours', () => {
    expect(st(factory({ allowedUnits: ['hours'] })).maxValue).toBe(720)
  })

  it('allows up to a month of minutes', () => {
    expect(st(factory({ allowedUnits: ['minutes'] })).maxValue).toBe(43200)
  })

  it('allows a year of days by default', () => {
    expect(st(factory({ allowedUnits: ['days'] })).maxValue).toBe(365)
  })

  it('allows the number of days the caller permits', () => {
    expect(st(factory({ allowedUnits: ['days'], maxDays: 30 })).maxValue).toBe(30)
  })

  it('allows twelve months', () => {
    expect(st(factory({ allowedUnits: ['months'] })).maxValue).toBe(12)
  })

  it('puts the ceiling on the number box', () => {
    const w = factory({ allowedUnits: ['hours'] })
    expect(w.findComponent(MInputNumber).props('max')).toBe(720)
    expect(w.findComponent(MInputNumber).props('min')).toBe(0)
  })

  // 800 hours is fine, 800 months is not — switching has to bring it in range.
  it('brings an over-large value down when the unit is switched', async () => {
    const w = factory({ allowedUnits: ['hours', 'months'] })
    st(w).textValue = 700
    await nextTick()
    st(w).setTimeUnit('months')
    await nextTick()
    expect(st(w).textValue).toBe(12)
  })

  it('leaves a value that already fits the new unit', async () => {
    const w = factory({ allowedUnits: ['hours', 'months'] })
    st(w).textValue = 5
    await nextTick()
    st(w).setTimeUnit('months')
    await nextTick()
    expect(st(w).textValue).toBe(5)
  })

  it('leaves an empty box alone when the unit is switched', async () => {
    const w = factory({ allowedUnits: ['hours', 'months'] })
    st(w).setTimeUnit('months')
    await nextTick()
    expect(st(w).textValue).toBeUndefined()
  })
})

describe('FlotoDaytimePicker — switching units', () => {
  it('re-reports the duration in the new unit', async () => {
    const w = factory({ modelValue: 2 * HOUR })
    st(w).setTimeUnit('minutes')
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([2 * MIN])
  })

  it('tells the parent which unit was chosen', async () => {
    const w = factory({ modelValue: HOUR })
    await w.findComponent(MSelect).vm.$emit('change', 'days')
    expect(w.emitted('timeUnit').at(-1)).toEqual(['days'])
  })

  it('re-reports the duration after the dropdown change', async () => {
    const w = factory({ modelValue: 2 * HOUR })
    st(w).currentType = 'days'
    await w.findComponent(MSelect).vm.$emit('change', 'days')
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([2 * DAY])
  })

  // While the unit is changing the incoming value is stale, so re-reading it
  // would undo the switch.
  it('does not re-read the stored duration mid-switch', async () => {
    const w = factory({ modelValue: 2 * HOUR })
    st(w).setTimeUnit('minutes')
    await w.setProps({ modelValue: 2 * MIN })
    expect(st(w).textValue).toBe(2)
  })

  it('re-reads a genuinely different duration', async () => {
    const w = factory({ modelValue: 2 * HOUR })
    await w.setProps({ modelValue: 5 * HOUR })
    expect(st(w).textValue).toBe(5)
  })

  it('does not re-read a duration that is what the box already means', async () => {
    const w = factory({ modelValue: 2 * HOUR })
    st(w).textValue = 3
    await nextTick()
    await w.setProps({ modelValue: 3 * HOUR })
    expect(st(w).textValue).toBe(3)
  })
})

describe('FlotoDaytimePicker — reporting the value', () => {
  it('reports the entered hours as milliseconds', async () => {
    const w = factory()
    st(w).textValue = 4
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([4 * HOUR])
    expect(w.emitted('change').at(-1)).toEqual([4 * HOUR])
  })

  it('reports zero for an emptied box', async () => {
    const w = factory({ modelValue: HOUR })
    st(w).textValue = 0
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([0])
  })

  it('reports zero for a value that is not a number', async () => {
    const w = factory({ modelValue: HOUR })
    st(w).textValue = 'abc'
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([0])
  })

  it('drops the fraction, since only whole units are stored', async () => {
    const w = factory()
    st(w).textValue = '2.9'
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([2 * HOUR])
  })

  it('describes the duration in words for the parent', async () => {
    const w = factory({ modelValue: 3 * HOUR })
    await w.setProps({ modelValue: 4 * HOUR })
    await nextTick()
    await nextTick()
    expect(w.emitted('descriptionValue').at(-1)).toEqual(['4 hours'])
  })
})

describe('FlotoDaytimePicker — what is on screen', () => {
  it('labels the box with the unit in use', () => {
    expect(factory().findComponent(MInputNumber).props('placeholder')).toBe('hours')
  })

  it('stores whole units only', () => {
    expect(factory().findComponent(MInputNumber).props('precision')).toBe(0)
  })

  it('locks both boxes of a disabled picker', () => {
    const w = factory({ disabled: true })
    expect(w.findComponent(MInputNumber).props('disabled')).toBe(true)
  })

  it('offers a unit dropdown when there is a choice to make', () => {
    const w = factory()
    expect(w.find('.unit-select').exists()).toBe(true)
    expect(w.findComponent(MSelect).props('disabled')).toBe(false)
  })

  // With one unit the dropdown still shows, so the user can see which it is,
  // but there is nothing to change.
  it('shows the single allowed unit, locked', () => {
    const w = factory({ allowedUnits: ['hours'] })
    expect(w.find('.unit-select').exists()).toBe(true)
    expect(w.findComponent(MSelect).props('disabled')).toBe(true)
  })

  it('carries the caller styling onto the dropdown', () => {
    const w = factory({ dayTimeTriggerStyle: { 'custom-trigger': true } })
    expect(w.find('.unit-select').classes()).toContain('custom-trigger')
  })
})
