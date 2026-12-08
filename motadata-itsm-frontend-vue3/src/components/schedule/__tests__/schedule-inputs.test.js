import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/filters/datetime', () => ({ default: (v) => `date:${v}` }))

vi.mock('./hour-input.vue', () => ({
  default: {
    name: 'HourInput',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div class="hour-input" />',
  },
}))

vi.mock('./day-input.vue', () => ({
  default: {
    name: 'DayInput',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div class="day-input" />',
  },
}))

vi.mock('../schedule/utils', () => ({
  getValidationRulesForIntervalTime: vi.fn((unit) => {
    if (unit === 'hours') return { min_value: 1, max_value: 23 }
    if (unit === 'days') return { min_value: 1, max_value: 365 }
    return {}
  }),
}))

import HourInput from '../hour-input.vue'
import DailyInput from '../daily-input.vue'
import WeeklyInput from '../weekly-input.vue'
import IntervalInput from '../interval-input.vue'
import { getValidationRulesForIntervalTime } from '../utils'

describe('HourInput', () => {
  it('renders without errors', () => {
    const wrapper = mount(HourInput, {
      props: { modelValue: 8 },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has 24 options (0-23)', () => {
    const wrapper = mount(HourInput, {
      props: { modelValue: 0 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.options.length).toBe(24)
  })

  it('option key 0 is midnight (12:00 AM)', () => {
    const wrapper = mount(HourInput, { props: { modelValue: 0 } })
    const state = wrapper.vm.$.setupState
    expect(state.options[0].key).toBe(0)
    expect(state.options[0].text).toMatch(/12:00 AM/i)
  })

  it('currentValue computed getter returns modelValue', () => {
    const wrapper = mount(HourInput, { props: { modelValue: 9 } })
    const state = wrapper.vm.$.setupState
    expect(state.currentValue).toBe(9)
  })

  it('currentValue setter emits update:modelValue', async () => {
    const wrapper = mount(HourInput, { props: { modelValue: 0 } })
    const state = wrapper.vm.$.setupState
    state.currentValue = 14
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([[14]])
  })
})

describe('DailyInput', () => {
  const modelValue = { startAt: 1000, recurringHour: 9 }

  it('renders without errors', () => {
    const wrapper = mount(DailyInput, { props: { modelValue } })
    expect(wrapper.exists()).toBe(true)
  })

  it('schedule computed getter returns modelValue', () => {
    const wrapper = mount(DailyInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    expect(state.schedule).toMatchObject(modelValue)
  })

  it('schedule computed setter emits update:modelValue', async () => {
    const wrapper = mount(DailyInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    state.schedule = { startAt: 2000, recurringHour: 10 }
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ recurringHour: 10 })
  })

  it('formatDatetime formats using datetime filter', () => {
    const wrapper = mount(DailyInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    expect(state.formatDatetime(12345)).toBe('date:12345')
  })
})

describe('WeeklyInput', () => {
  const modelValue = { startAt: 1000, recurringDay: 2, recurringHour: 9 }

  it('renders without errors', () => {
    const wrapper = mount(WeeklyInput, { props: { modelValue } })
    expect(wrapper.exists()).toBe(true)
  })

  it('schedule computed getter returns modelValue', () => {
    const wrapper = mount(WeeklyInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    expect(state.schedule).toMatchObject(modelValue)
  })

  it('schedule computed setter emits update:modelValue', async () => {
    const wrapper = mount(WeeklyInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    state.schedule = { startAt: 3000, recurringDay: 5, recurringHour: 11 }
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })
})

describe('IntervalInput', () => {
  const modelValue = { startAt: 1000, timeInterval: 5, timeIntervalUnit: 'hours' }

  it('renders without errors', () => {
    const wrapper = mount(IntervalInput, { props: { modelValue } })
    expect(wrapper.exists()).toBe(true)
  })

  it('schedule computed getter returns modelValue', () => {
    const wrapper = mount(IntervalInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    expect(state.schedule).toMatchObject(modelValue)
  })

  it('schedule setter emits update:modelValue', async () => {
    const wrapper = mount(IntervalInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    state.schedule = { startAt: 2000, timeInterval: 3, timeIntervalUnit: 'days' }
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('validationRules includes getValidationRulesForIntervalTime result', () => {
    const wrapper = mount(IntervalInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    expect(state.validationRules).toMatchObject({ required: true, nonzero: true })
  })

  it('defaults allowedUnits to hours and days', () => {
    const wrapper = mount(IntervalInput, { props: { modelValue } })
    expect(wrapper.props('allowedUnits')).toEqual(['hours', 'days'])
  })
})

describe('getValidationRulesForIntervalTime util', () => {
  it('returns hours range for hours', () => {
    expect(getValidationRulesForIntervalTime('hours')).toEqual({ min_value: 1, max_value: 23 })
  })

  it('returns days range for days', () => {
    expect(getValidationRulesForIntervalTime('days')).toEqual({ min_value: 1, max_value: 365 })
  })

  it('returns empty for unknown unit', () => {
    expect(getValidationRulesForIntervalTime('weeks')).toEqual({})
  })
})
