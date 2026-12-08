import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({ default: (v) => `date:${v}` }))

vi.mock('./hour-input.vue', () => ({
  default: {
    name: 'HourInput',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div class="hour-input" />',
  },
}))

vi.mock('./month-input.vue', () => ({
  default: {
    name: 'MonthInput',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div class="month-input" />',
  },
}))

import MonthlyInput from '../monthly-input.vue'

describe('MonthlyInput', () => {
  const modelValue = {
    startAt: 1000,
    recurringDate: 15,
    recurringHour: 9,
    recurringMonth: [1, 6],
  }

  it('renders without errors', () => {
    const wrapper = mount(MonthlyInput, { props: { modelValue } })
    expect(wrapper.exists()).toBe(true)
  })

  it('schedule computed getter returns modelValue', () => {
    const wrapper = mount(MonthlyInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    expect(state.schedule).toMatchObject(modelValue)
  })

  it('schedule computed setter emits update:modelValue', async () => {
    const wrapper = mount(MonthlyInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    const newValue = {
      startAt: 2000,
      recurringDate: 20,
      recurringHour: 14,
      recurringMonth: [3],
    }
    state.schedule = newValue
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject(newValue)
  })

  it('dateOptions has 31 entries (1-31)', () => {
    const wrapper = mount(MonthlyInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    expect(state.dateOptions.length).toBe(31)
    expect(state.dateOptions[0]).toEqual({ text: 1, key: 1 })
    expect(state.dateOptions[30]).toEqual({ text: 31, key: 31 })
  })

  it('monthOptions has 12 entries (1-12)', () => {
    const wrapper = mount(MonthlyInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    expect(state.monthOptions.length).toBe(12)
    expect(state.monthOptions[0]).toEqual({ text: 1, key: 1 })
    expect(state.monthOptions[11]).toEqual({ text: 12, key: 12 })
  })

  it('formatDatetime formats using datetime filter', () => {
    const wrapper = mount(MonthlyInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    expect(state.formatDatetime(99999)).toBe('date:99999')
  })
})
