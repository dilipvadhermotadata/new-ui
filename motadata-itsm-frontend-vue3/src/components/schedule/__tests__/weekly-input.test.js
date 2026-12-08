import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `formatted-${v}`),
}))

vi.mock('moment', () => {
  const fn = vi.fn(() => ({ valueOf: () => 1000, format: () => '12:00 AM' }))
  fn.default = fn
  return { default: fn }
})

vi.mock('../time-input.vue', () => ({
  default: {
    name: 'TimeInput',
    props: ['hour', 'minute', 'disabled'],
    emits: ['update:hour', 'update:minute'],
    template: '<div class="time-input-stub" />',
  },
}))

vi.mock('../day-input.vue', () => ({
  default: {
    name: 'DayInput',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div class="day-input-stub" />',
  },
}))

import WeeklyInput from '../weekly-input.vue'

const mountComp = (props = {}) =>
  mount(WeeklyInput, {
    props: {
      modelValue: { startAt: 100, recurringDay: 'monday', recurringHour: 10 },
      ...props,
    },
  })

describe('WeeklyInput', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('schedule computed returns modelValue', () => {
    const mv = { startAt: 200, recurringDay: 'friday', recurringHour: 14 }
    const wrapper = mountComp({ modelValue: mv })
    const state = wrapper.vm.$.setupState
    expect(state.schedule).toEqual(mv)
  })

  it('schedule setter emits update:modelValue', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.schedule = { startAt: 999 }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({ startAt: 999 })
  })

  it('renders HourInput component', () => {
    const wrapper = mountComp()
    expect(wrapper.findComponent({ name: 'TimeInput' }).exists()).toBe(true)
  })

  it('renders DayInput component', () => {
    const wrapper = mountComp()
    expect(wrapper.findComponent({ name: 'DayInput' }).exists()).toBe(true)
  })

  it('shows --- when disabled and startAt is falsy', () => {
    const wrapper = mountComp({
      modelValue: { startAt: 0, recurringDay: 'monday', recurringHour: 10 },
      disabled: true,
    })
    expect(wrapper.text()).toContain('---')
  })

  it('formatDatetime returns formatted string', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.formatDatetime(77)).toBe('formatted-77')
  })
})
