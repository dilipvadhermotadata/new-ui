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

import DailyInput from '../daily-input.vue'

const mountComp = (props = {}) =>
  mount(DailyInput, {
    props: {
      modelValue: { startAt: 0, recurringHour: 10 },
      ...props,
    },
  })

describe('DailyInput', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('schedule computed getter returns modelValue', () => {
    const mv = { startAt: 123, recurringHour: 5 }
    const wrapper = mountComp({ modelValue: mv })
    const state = wrapper.vm.$.setupState
    expect(state.schedule).toEqual(mv)
  })

  it('schedule computed setter emits update:modelValue', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const newVal = { startAt: 999, recurringHour: 12 }
    state.schedule = newVal
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(newVal)
  })

  it('renders HourInput sub-component', () => {
    const wrapper = mountComp()
    expect(wrapper.findComponent({ name: 'TimeInput' }).exists()).toBe(true)
  })

  it('shows --- when disabled and startAt is falsy', () => {
    const wrapper = mountComp({
      modelValue: { startAt: 0, recurringHour: 10 },
      disabled: true,
    })
    expect(wrapper.text()).toContain('---')
  })

  it('formatDatetime calls the datetime filter', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.formatDatetime(123)).toBe('formatted-123')
  })
})
