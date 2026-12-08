import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import MonthInput from '../month-input.vue'

describe('MonthInput', () => {
  it('renders without errors', () => {
    const wrapper = mount(MonthInput, {
      props: { modelValue: [1] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has 12 options (January-December)', () => {
    const wrapper = mount(MonthInput, {
      props: { modelValue: [1] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.options.length).toBe(12)
  })

  it('option keys range from 1 to 12', () => {
    const wrapper = mount(MonthInput, {
      props: { modelValue: [1] },
    })
    const state = wrapper.vm.$.setupState
    const keys = state.options.map((o) => o.key)
    expect(keys).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })

  it('each option has a text property', () => {
    const wrapper = mount(MonthInput, {
      props: { modelValue: [1] },
    })
    const state = wrapper.vm.$.setupState
    state.options.forEach((o) => {
      expect(typeof o.text).toBe('string')
      expect(o.text.length).toBeGreaterThan(0)
    })
  })

  it('currentValue computed getter returns modelValue', () => {
    const wrapper = mount(MonthInput, {
      props: { modelValue: [3, 6, 9] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.currentValue).toEqual([3, 6, 9])
  })

  it('currentValue setter emits update:modelValue', async () => {
    const wrapper = mount(MonthInput, {
      props: { modelValue: [1] },
    })
    const state = wrapper.vm.$.setupState
    state.currentValue = [2, 5]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([[[2, 5]]])
  })

  it('renders disabled text when disabled is true with values', () => {
    const wrapper = mount(MonthInput, {
      props: { modelValue: [1, 2], disabled: true },
    })
    expect(wrapper.find('span').exists()).toBe(true)
  })

  it('renders --- when disabled and no value', () => {
    const wrapper = mount(MonthInput, {
      props: { modelValue: undefined, disabled: true },
    })
    expect(wrapper.text()).toContain('---')
  })
})
