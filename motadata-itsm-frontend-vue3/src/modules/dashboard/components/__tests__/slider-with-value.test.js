import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SliderWithValue from '../slider-with-value.vue'

const stubs = {
  MSlider: {
    name: 'MSlider',
    props: ['modelValue', 'marks'],
    template: '<div class="slider" />',
  },
  MInputNumber: { name: 'MInputNumber', props: ['value'], template: '<div class="number" />' },
}

const mountSlider = (props) => mount(SliderWithValue, { props, global: { stubs } })

describe('SliderWithValue', () => {
  it('shows the number input when no marks are given', () => {
    expect(mountSlider({ modelValue: 14 }).find('.number').exists()).toBe(true)
  })

  it('drops the number input when marks label the stops', () => {
    const wrapper = mountSlider({ modelValue: 1, max: 2, marks: { 0: 'S', 1: 'M', 2: 'L' } })
    expect(wrapper.find('.number').exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'MSlider' }).props('marks')).toEqual({
      0: 'S',
      1: 'M',
      2: 'L',
    })
  })

  it('clamps emitted values to min/max and ignores a cleared input', async () => {
    const wrapper = mountSlider({ modelValue: 10, min: 0, max: 32 })
    const slider = wrapper.findComponent({ name: 'MSlider' })
    await slider.vm.$emit('update:modelValue', 99)
    await slider.vm.$emit('update:modelValue', null)
    expect(wrapper.emitted('update:modelValue')).toEqual([[32]])
  })
})
