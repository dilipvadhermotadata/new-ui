import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('moment', () => {
  const format = vi.fn().mockReturnValue('12:00 AM')
  const momentFn = vi.fn(() => ({ format }))
  momentFn.default = momentFn
  return { default: momentFn }
})

import HourInput from '../hour-input.vue'

const mountComp = (props = {}) =>
  mount(HourInput, {
    props: {
      modelValue: undefined,
      ...props,
    },
  })

describe('HourInput', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('generates 24 hour options (0-23)', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.options).toHaveLength(24)
    expect(state.options[0].key).toBe(0)
    expect(state.options[23].key).toBe(23)
  })

  it('shows FlotoDropdownPicker when not disabled', () => {
    const wrapper = mountComp({ disabled: false })
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(true)
  })

  it('shows text when disabled and value is set', () => {
    const wrapper = mountComp({ disabled: true, modelValue: 5 })
    // When disabled, it renders a span with the text from options
    expect(wrapper.find('span').exists()).toBe(true)
  })

  it('shows --- when disabled and no value', () => {
    const wrapper = mountComp({ disabled: true, modelValue: undefined })
    expect(wrapper.find('span').text()).toBe('---')
  })

  it('emits update:modelValue via computed setter', () => {
    const wrapper = mountComp({ modelValue: 3 })
    const state = wrapper.vm.$.setupState
    state.currentValue = 10
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe(10)
  })
})
