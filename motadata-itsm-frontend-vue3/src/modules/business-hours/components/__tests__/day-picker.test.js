import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DayPicker from '../day-picker.vue'

describe('DayPicker', () => {
  it('renders the underlying FlotoDropdownPicker', () => {
    const wrapper = mount(DayPicker)
    expect(wrapper.find('.stub-FlotoDropdownPicker').exists()).toBe(true)
  })

  it('builds 7 day options (Monday → Sunday) with capitalised English day keys', () => {
    const wrapper = mount(DayPicker, {
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            props: ['options'],
            template: '<div class="capture" :data-keys="options.map(o => o.key).join(\',\')" />',
          },
        },
      },
    })
    const keys = wrapper.find('.capture').attributes('data-keys').split(',')
    expect(keys).toHaveLength(7)
    expect(keys).toEqual([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ])
  })

  it('emits update:modelValue when underlying picker writes back', async () => {
    const wrapper = mount(DayPicker, { props: { modelValue: 'Monday' } })
    // simulate the v-model two-way binding via the computed setter
    wrapper.vm.currentValue = 'Friday'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['Friday'])
  })

  it('reads modelValue through the computed getter', () => {
    const wrapper = mount(DayPicker, { props: { modelValue: 'Wednesday' } })
    expect(wrapper.vm.currentValue).toBe('Wednesday')
  })

  it('returns undefined for the computed when modelValue is unset', () => {
    const wrapper = mount(DayPicker)
    expect(wrapper.vm.currentValue).toBeUndefined()
  })
})
