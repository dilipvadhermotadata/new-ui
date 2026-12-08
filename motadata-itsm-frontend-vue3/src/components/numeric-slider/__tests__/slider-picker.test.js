import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import SliderPicker from '../slider-picker.vue'

describe('SliderPicker', () => {
  it('renders without errors', () => {
    const wrapper = mount(SliderPicker, {
      props: { modelValue: 5, min: 0, max: 10 },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('handleChange emits update:modelValue as number', () => {
    const wrapper = mount(SliderPicker, {
      props: { modelValue: 5, min: 0, max: 10 },
    })
    const state = wrapper.vm.$.setupState
    state.handleChange('7')
    expect(wrapper.emitted('update:modelValue')).toEqual([[7]])
  })

  it('handleChange emits change event', () => {
    const wrapper = mount(SliderPicker, {
      props: { modelValue: 5, min: 0, max: 10 },
    })
    const state = wrapper.vm.$.setupState
    state.handleChange(3)
    expect(wrapper.emitted('change')).toEqual([[3]])
  })

  it('handleChange emits blur event', () => {
    const wrapper = mount(SliderPicker, {
      props: { modelValue: 5, min: 0, max: 10 },
    })
    const state = wrapper.vm.$.setupState
    state.handleChange(8)
    expect(wrapper.emitted('blur')).toEqual([[8]])
  })

  it('converts string value to number', () => {
    const wrapper = mount(SliderPicker, {
      props: { modelValue: 0, min: 0, max: 100 },
    })
    const state = wrapper.vm.$.setupState
    state.handleChange('42')
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe(42)
    expect(typeof wrapper.emitted('update:modelValue')[0][0]).toBe('number')
  })

  it('passes min, max, step, dots, disabled as props', () => {
    const wrapper = mount(SliderPicker, {
      props: { modelValue: 2, min: 1, max: 5, step: 1, dots: true, disabled: true },
    })
    expect(wrapper.props('min')).toBe(1)
    expect(wrapper.props('max')).toBe(5)
    expect(wrapper.props('disabled')).toBe(true)
    expect(wrapper.props('dots')).toBe(true)
  })

  it('defaults min=0, max=10, step=1, dots=false', () => {
    const wrapper = mount(SliderPicker, {
      props: { modelValue: 0 },
    })
    const state = wrapper.vm.$.setupState
    // props defaults
    expect(wrapper.props('min')).toBe(0)
    expect(wrapper.props('max')).toBe(10)
    expect(wrapper.props('step')).toBe(1)
    expect(wrapper.props('dots')).toBe(false)
  })
})
