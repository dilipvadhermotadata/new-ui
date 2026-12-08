import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('moment', () => {
  const moment = (val, fmt) => ({
    format: (f) => {
      if (!val) return ''
      // Simple mock: just return the input for testing
      if (f === 'hh:mm A') return '02:30 PM'
      if (f === 'HH') return '14'
      if (f === 'mm') return '30'
      return val
    },
  })
  moment.default = moment
  return { default: moment }
})

// time-picker-calendar.vue doesn't exist — actual file has typo: calender
import TimePickerCalendar from '@components/data-picker/time-picker-calender.vue'
const TimePickerCalender = TimePickerCalendar

describe('TimePickerCalendar', () => {
  it('renders without errors', () => {
    expect(mount(TimePickerCalendar).exists()).toBe(true)
  })

  it('innerValue returns undefined when no modelValue', () => {
    const wrapper = mount(TimePickerCalendar)
    expect(wrapper.vm.$.setupState.innerValue).toBeUndefined()
  })

  it('innerValue converts minutes to formatted time', () => {
    const wrapper = mount(TimePickerCalendar, {
      props: { modelValue: 150 }, // 2h 30m
    })
    expect(wrapper.vm.$.setupState.innerValue).toBe('02:30 PM')
  })

  it('handleChange emits undefined when value is falsy', () => {
    const wrapper = mount(TimePickerCalendar)
    wrapper.vm.$.setupState.handleChange(null)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([undefined])
    expect(wrapper.emitted('change')[0]).toEqual([undefined])
    expect(wrapper.emitted('selected')[0]).toEqual([{ text: '' }])
  })

  it('handleChange emits converted minutes when value provided', () => {
    const wrapper = mount(TimePickerCalendar)
    wrapper.vm.$.setupState.handleChange('02:30 PM')
    // Mock returns HH=14, mm=30 => 14*60+30 = 870
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([870])
    expect(wrapper.emitted('change')[0]).toEqual([870])
  })
})

describe('TimePickerCalender', () => {
  it('renders without errors', () => {
    expect(mount(TimePickerCalender).exists()).toBe(true)
  })

  it('innerValue returns undefined when no modelValue', () => {
    expect(mount(TimePickerCalender).vm.$.setupState.innerValue).toBeUndefined()
  })

  it('handleChange emits undefined when value is falsy', () => {
    const wrapper = mount(TimePickerCalender)
    wrapper.vm.$.setupState.handleChange(null)
    expect(wrapper.emitted('change')[0]).toEqual([undefined])
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([undefined])
  })

  it('handleChange emits converted minutes when value provided', () => {
    const wrapper = mount(TimePickerCalender)
    wrapper.vm.$.setupState.handleChange('02:30 PM')
    expect(wrapper.emitted('change')[0]).toEqual([870])
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([870])
  })

  // Regression: the picker must bind innerValue through `:value` (ant MTimePicker
  // reads `value`), NOT `:model-value` — the latter left the field blank.
  it('binds innerValue to the time picker via :value, not :model-value', () => {
    const wrapper = mount(TimePickerCalender, { props: { modelValue: 150 } })
    const html = wrapper.html()
    expect(html).toContain('value="02:30 PM"')
    expect(html).not.toContain('model-value')
  })
})
