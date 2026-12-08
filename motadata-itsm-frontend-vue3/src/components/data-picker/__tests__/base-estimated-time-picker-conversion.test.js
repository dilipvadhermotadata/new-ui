import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, h } from 'vue'

// base-estimated-time-picker.test.js covers the trigger and the min clamp only.
// The unit conversion — the whole point of this component — plus the emit path,
// the as-input auto-commit and the single-unit label are unreached.

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import EstimatedTimePicker from '../_base-estimated-time-picker.vue'

const MInputNumber = {
  name: 'MInputNumber',
  props: {
    value: null,
    min: Number,
    max: Number,
    disabled: Boolean,
    precision: Number,
    autoFocus: Boolean,
    placeholder: String,
  },
  emits: ['update:value'],
  template: '<input class="num" :value="value" />',
}

const MSelect = {
  name: 'MSelect',
  props: { value: null, options: null, disabled: Boolean, allowClear: Boolean },
  emits: ['update:value', 'change'],
  template: '<div class="unit-select" />',
}

const stubs = {
  MInputNumber,
  MSelect,
  MInputGroup: { name: 'MInputGroup', template: '<div class="group"><slot /></div>' },
  MIcon: { name: 'MIcon', props: { name: String }, template: '<i :class="`icon-${name}`" />' },
  FlotoForm: {
    name: 'FlotoForm',
    emits: ['submit'],
    setup(_, { slots, emit }) {
      const submit = () => emit('submit')
      return () => h('form', { class: 'form' }, [slots.default?.(), slots.submit?.({ submit })])
    },
  },
}

const st = (w) => w.vm.$.setupState
const HOUR = 3600000
const DAY = 86400000

const factory = (props = {}, opts = {}) =>
  mount(EstimatedTimePicker, {
    props: { allowedUnits: ['hours', 'days'], ...props },
    global: { stubs },
    ...opts,
  })

beforeEach(() => vi.clearAllMocks())

describe('FlotoEstimatedTimePicker — reading a stored duration', () => {
  it('shows a stored duration in the current unit', () => {
    expect(st(factory({ modelValue: 2 * HOUR })).textValue).toBe(2)
  })

  it('converts to whichever unit is showing', async () => {
    const w = factory({ modelValue: 2 * HOUR })
    st(w).currentType = 'minutes'
    await nextTick()
    expect(st(w).textValue).toBe(120)
  })

  it('shows a fractional value when the duration does not divide evenly', async () => {
    const w = factory({ modelValue: 12 * HOUR, allowedUnits: ['days'] })
    await nextTick()
    expect(st(w).textValue).toBe(0.5)
  })

  // With an explicit unit the caller is storing a plain count, not milliseconds.
  it('takes the number at face value when the caller fixes the unit', () => {
    expect(st(factory({ modelValue: 5, timeUnit: 'days' })).textValue).toBe(5)
  })

  it('falls back to the minimum for an empty duration', () => {
    expect(st(factory({ modelValue: 0, min: 3 })).textValue).toBe(3)
  })

  it('falls back to zero when there is no minimum either', () => {
    expect(st(factory({ modelValue: 0 })).textValue).toBe(0)
  })

  it('re-reads when the stored duration changes', async () => {
    const w = factory({ modelValue: HOUR })
    await w.setProps({ modelValue: 3 * HOUR })
    expect(st(w).textValue).toBe(3)
  })

  it('treats a missing duration as zero', () => {
    expect(st(factory()).formatedValue(undefined)).toBe(0)
  })

  it('reads a numeric string as a number', () => {
    expect(st(factory()).formatedValue('42')).toBe(42)
  })
})

describe('FlotoEstimatedTimePicker — committing a value', () => {
  it('stores the entered hours as milliseconds', async () => {
    const w = factory({ modelValue: 0 })
    st(w).showInput = true
    st(w).textValue = 2
    st(w).update()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([2 * HOUR])
    expect(w.emitted('change').at(-1)).toEqual([2 * HOUR])
  })

  it('stores days as milliseconds too', async () => {
    const w = factory({ modelValue: 0 })
    st(w).currentType = 'days'
    await nextTick()
    st(w).textValue = 3
    st(w).update()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([3 * DAY])
  })

  it('stores a plain count when the caller fixed the unit', () => {
    const w = factory({ modelValue: 0, timeUnit: 'days' })
    st(w).textValue = 3
    st(w).update()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([3])
  })

  it('stores zero for an emptied box', () => {
    const w = factory({ modelValue: HOUR })
    st(w).textValue = 0
    st(w).update()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([0])
  })

  it('stores zero for a value that is not a number', () => {
    const w = factory({ modelValue: HOUR })
    st(w).textValue = 'abc'
    st(w).update()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([0])
  })

  it('stores zero for a cleared box', () => {
    const w = factory({ modelValue: HOUR })
    st(w).textValue = null
    st(w).update()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([0])
  })

  it('drops the fraction when no decimals are allowed', () => {
    const w = factory({ modelValue: 0 })
    st(w).textValue = '2.7'
    st(w).update()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([2 * HOUR])
  })

  it('keeps the fraction when decimals are allowed', () => {
    const w = factory({ modelValue: 0, precision: 2 })
    st(w).textValue = '2.5'
    st(w).update()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([2.5 * HOUR])
  })

  it('closes the editor once the value is committed', () => {
    const w = factory({ modelValue: 0 })
    st(w).showInput = true
    st(w).textValue = 1
    st(w).update()
    expect(st(w).showInput).toBe(false)
  })

  it('keeps an always-open editor open', () => {
    const w = factory({ modelValue: 0, asInput: true })
    st(w).update()
    expect(st(w).showInput).toBe(true)
  })

  it('commits when the form is submitted', async () => {
    const w = factory({ modelValue: 0, asInput: true })
    st(w).textValue = 4
    await w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    expect(w.emitted('update:modelValue').at(-1)).toEqual([4 * HOUR])
  })
})

describe('FlotoEstimatedTimePicker — switching units', () => {
  it('keeps the same span of time when the unit changes', async () => {
    const w = factory({ modelValue: 2 * HOUR })
    st(w).currentType = 'minutes'
    await nextTick()
    expect(st(w).textValue).toBe(120)
  })

  it('converts up as well as down', async () => {
    const w = factory({ modelValue: 48 * HOUR })
    st(w).currentType = 'days'
    await nextTick()
    expect(st(w).textValue).toBe(2)
  })

  it('leaves an empty box alone', async () => {
    const w = factory({ modelValue: 0 })
    st(w).currentType = 'minutes'
    await nextTick()
    expect(st(w).textValue).toBe(0)
  })

  // With a fixed unit the number means something else entirely, so rescaling
  // it would silently change the stored value.
  it('does not rescale when the caller fixed the unit', async () => {
    const w = factory({ modelValue: 5, timeUnit: 'hours' })
    st(w).currentType = 'minutes'
    await nextTick()
    expect(st(w).textValue).toBe(5)
  })

  it('tells the parent which unit is showing', async () => {
    const w = factory({ modelValue: HOUR, asInput: true })
    await w.findComponent(MSelect).vm.$emit('change', 'days')
    expect(w.emitted('update:timeUnit').at(-1)).toEqual(['days'])
  })

  it('follows a unit the parent switches to', async () => {
    const w = factory({ modelValue: 5, timeUnit: 'hours' })
    await w.setProps({ timeUnit: 'days' })
    expect(st(w).currentType).toBe('days')
  })

  it('keeps the current unit when the parent clears it', async () => {
    const w = factory({ modelValue: 5, timeUnit: 'hours' })
    await w.setProps({ timeUnit: undefined })
    expect(st(w).currentType).toBe('hours')
  })
})

describe('FlotoEstimatedTimePicker — committing as the user types', () => {
  it('commits a typed value straight away in always-open mode', async () => {
    const w = factory({ modelValue: 0, asInput: true })
    st(w).textValue = 3
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([3 * HOUR])
  })

  it('waits for the form in the pop-open mode', async () => {
    const w = factory({ modelValue: 0 })
    st(w).showInput = true
    st(w).textValue = 3
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('commits straight away when the unit is switched in always-open mode', async () => {
    const w = factory({ modelValue: 2 * HOUR, asInput: true })
    await w.findComponent(MSelect).vm.$emit('change', 'minutes')
    st(w).currentType = 'minutes'
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([2 * HOUR])
  })

  it('waits for the form when the unit is switched in pop-open mode', async () => {
    const w = factory({ modelValue: 2 * HOUR })
    st(w).currentType = 'minutes'
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('FlotoEstimatedTimePicker — the units on offer', () => {
  it('offers every unit when nothing is restricted', () => {
    const w = factory({ allowedUnits: [] })
    expect(st(w).durationOptions.map((o) => o.value)).toEqual([
      'minutes',
      'hours',
      'days',
      'months',
    ])
  })

  it('offers only the allowed ones, in the canonical order', () => {
    const w = factory({ allowedUnits: ['days', 'minutes'] })
    expect(st(w).durationOptions.map((o) => o.value)).toEqual(['minutes', 'days'])
  })

  it('offers a caller-supplied unit', () => {
    const w = factory({
      allowedUnits: ['weeks'],
      additionalUnits: [{ text: 'w', value: 'weeks', key: 'weeks' }],
    })
    expect(st(w).durationOptions.map((o) => o.value)).toEqual(['weeks'])
  })

  it('starts on the first unit on offer', async () => {
    const w = factory({ allowedUnits: ['days', 'minutes'] })
    expect(st(w).currentType).toBe('minutes')
    await nextTick()
    expect(w.emitted('update:timeUnit')[0]).toEqual(['minutes'])
  })

  it('starts on the unit the caller fixed', async () => {
    const w = factory({ timeUnit: 'days' })
    await nextTick()
    expect(st(w).currentType).toBe('days')
    expect(w.emitted('update:timeUnit')).toBeUndefined()
  })
})

describe('FlotoEstimatedTimePicker — what is on screen', () => {
  it('shows the stored value and a clock to click', () => {
    const w = factory({ modelValue: 2 * HOUR })
    expect(w.text()).toContain('2')
    expect(w.find('.icon-clock').exists()).toBe(true)
  })

  it('invites the user to pick when there is nothing stored', () => {
    expect(factory({ modelValue: 0 }).text()).toContain('select')
  })

  it('opens the editor on click', async () => {
    const w = factory({ modelValue: 0 })
    await w.find('.cursor-pointer').trigger('click')
    expect(w.find('.form').exists()).toBe(true)
  })

  it('stays shut for a disabled picker', async () => {
    const w = factory({ modelValue: 0, disabled: true })
    await w.find('.cursor-pointer').trigger('click')
    expect(w.find('.form').exists()).toBe(false)
  })

  it('lets the caller replace the trigger', () => {
    const w = factory({ modelValue: 0 }, { slots: { trigger: '<b class="own" />' } })
    expect(w.find('.own').exists()).toBe(true)
  })

  it('offers a unit dropdown when there is a choice to make', () => {
    expect(factory({ modelValue: 0, asInput: true }).find('.unit-select').exists()).toBe(true)
  })

  // With one unit there is nothing to choose, so it becomes a static label.
  it('shows a plain label when only one unit is allowed', () => {
    const w = factory({ modelValue: 0, asInput: true, allowedUnits: ['hours'] })
    expect(w.find('.unit-select').exists()).toBe(false)
    expect(w.text()).toContain('hours')
  })

  it('shows no unit at all when the caller hides it', () => {
    const w = factory({ modelValue: 0, asInput: true, hideUnitSelection: true })
    expect(w.find('.unit-select').exists()).toBe(false)
  })

  it('offers save and cancel in the pop-open editor', async () => {
    const w = factory({ modelValue: 0 })
    await w.find('.cursor-pointer').trigger('click')
    expect(w.find('.icon-check').exists()).toBe(true)
    expect(w.find('.icon-times').exists()).toBe(true)
  })

  it('offers neither in the always-open editor', () => {
    const w = factory({ modelValue: 0, asInput: true })
    expect(w.find('.icon-check').exists()).toBe(false)
  })

  it('commits when save is clicked', async () => {
    const w = factory({ modelValue: 0 })
    await w.find('.cursor-pointer').trigger('click')
    st(w).textValue = 5
    await w.find('.icon-check').element.parentElement.click()
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([5 * HOUR])
  })

  it('shuts without committing when cancel is clicked', async () => {
    const w = factory({ modelValue: 0 })
    await w.find('.cursor-pointer').trigger('click')
    st(w).textValue = 5
    await w.find('.icon-times').element.parentElement.click()
    await nextTick()
    expect(w.find('.form').exists()).toBe(false)
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('passes the bounds and precision to the number box', () => {
    const w = factory({ modelValue: 0, asInput: true, min: 1, max: 9, precision: 2 })
    const n = w.findComponent(MInputNumber)
    expect(n.props('min')).toBe(1)
    expect(n.props('max')).toBe(9)
    expect(n.props('precision')).toBe(2)
  })

  it('locks the boxes of a disabled picker', () => {
    const w = factory({ modelValue: 0, asInput: true, disabled: true })
    expect(w.findComponent(MInputNumber).props('disabled')).toBe(true)
    expect(w.findComponent(MSelect).props('disabled')).toBe(true)
  })

  it('focuses the box only when the editor was popped open', () => {
    expect(
      factory({ modelValue: 0, asInput: true }).findComponent(MInputNumber).props('autoFocus')
    ).toBe(false)
    const w = factory({ modelValue: 0 })
    st(w).showInput = true
    return nextTick().then(() => {
      expect(w.findComponent(MInputNumber).props('autoFocus')).toBe(true)
    })
  })
})

describe('FlotoEstimatedTimePicker — the minimum', () => {
  it('raises a value that is below it', async () => {
    const w = factory({ modelValue: 0, min: 5 })
    await nextTick()
    expect(w.emitted('update:modelValue')[0]).toEqual([5])
    expect(w.emitted('change')[0]).toEqual([5])
  })

  it('leaves a value that already meets it', async () => {
    const w = factory({ modelValue: HOUR, min: 5 })
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('does nothing when there is no minimum', async () => {
    const w = factory({ modelValue: 0 })
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('FlotoEstimatedTimePicker — reset', () => {
  it('shuts the editor and restores the stored value', async () => {
    const w = factory({ modelValue: 2 * HOUR })
    st(w).showInput = true
    st(w).textValue = 99
    st(w).reset()
    expect(st(w).showInput).toBe(false)
    expect(st(w).textValue).toBe(2)
  })
})
