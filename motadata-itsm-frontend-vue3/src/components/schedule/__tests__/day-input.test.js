import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import DayInput from '../day-input.vue'

describe('DayInput', () => {
  it('renders without errors', () => {
    const wrapper = mount(DayInput, {
      props: { modelValue: [1] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has 7 options (Monday-Sunday)', () => {
    const wrapper = mount(DayInput, {
      props: { modelValue: [1] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.options.length).toBe(7)
  })

  it('option keys range from 1 to 7', () => {
    const wrapper = mount(DayInput, {
      props: { modelValue: [1] },
    })
    const state = wrapper.vm.$.setupState
    const keys = state.options.map((o) => o.key)
    expect(keys).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('each option has a text property', () => {
    const wrapper = mount(DayInput, {
      props: { modelValue: [1] },
    })
    const state = wrapper.vm.$.setupState
    state.options.forEach((o) => {
      expect(typeof o.text).toBe('string')
      expect(o.text.length).toBeGreaterThan(0)
    })
  })

  it('currentValue computed getter returns modelValue', () => {
    const wrapper = mount(DayInput, {
      props: { modelValue: [2, 4] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.currentValue).toEqual([2, 4])
  })

  it('currentValue setter emits update:modelValue', async () => {
    const wrapper = mount(DayInput, {
      props: { modelValue: [1] },
    })
    const state = wrapper.vm.$.setupState
    state.currentValue = [3, 5]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([[[3, 5]]])
  })

  it('renders disabled text when disabled is true with values', () => {
    const wrapper = mount(DayInput, {
      props: { modelValue: [1, 2], disabled: true },
    })
    expect(wrapper.find('span').exists()).toBe(true)
  })

  it('renders --- when disabled and no value', () => {
    const wrapper = mount(DayInput, {
      props: { modelValue: undefined, disabled: true },
    })
    expect(wrapper.text()).toContain('---')
  })
})
