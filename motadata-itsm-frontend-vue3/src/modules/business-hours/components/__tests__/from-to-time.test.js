import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FromToTime from '../from-to-time.vue'

describe('FromToTime', () => {
  it('renders without errors', () => {
    const wrapper = mount(FromToTime)
    expect(wrapper.exists()).toBe(true)
  })

  it('reads from modelValue when provided', () => {
    const wrapper = mount(FromToTime, {
      props: { modelValue: { fromTime: '09:00', toTime: '17:00' } },
    })
    expect(wrapper.vm.currentValue).toEqual({ fromTime: '09:00', toTime: '17:00' })
  })

  it('falls back to legacy `value` prop when modelValue is undefined', () => {
    const wrapper = mount(FromToTime, {
      props: { value: { fromTime: '08:00', toTime: '16:00' } },
    })
    expect(wrapper.vm.currentValue).toEqual({ fromTime: '08:00', toTime: '16:00' })
  })

  it('returns {} when neither modelValue nor value is provided', () => {
    const wrapper = mount(FromToTime)
    expect(wrapper.vm.currentValue).toEqual({})
  })

  it('handleChange merges incoming change with current value and emits change', () => {
    const wrapper = mount(FromToTime, {
      props: { value: { fromTime: '09:00', toTime: '17:00' } },
    })
    wrapper.vm.handleChange({ fromTime: '10:00' })
    expect(wrapper.emitted('change')).toHaveLength(1)
    expect(wrapper.emitted('change')[0][0]).toEqual({ fromTime: '10:00', toTime: '17:00' })
  })

  it('does not render the remove icon when removable is false', () => {
    const wrapper = mount(FromToTime)
    expect(wrapper.find('.stub-MIcon').exists()).toBe(false)
  })

  it('renders a remove icon when removable is true', () => {
    const wrapper = mount(FromToTime, { props: { removable: true } })
    expect(wrapper.find('.stub-MIcon').exists()).toBe(true)
  })
})
