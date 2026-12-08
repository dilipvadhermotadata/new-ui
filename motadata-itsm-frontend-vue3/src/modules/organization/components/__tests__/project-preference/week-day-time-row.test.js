import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('moment', () => {
  const m = vi.fn((val, format, locale) => ({
    format: () => (val === '10:00 AM' ? '10:00 AM' : '06:00 PM'),
  }))
  return { default: m }
})
vi.mock('../../project-preference/from-to-time.vue', () => ({
  default: { template: '<div />', name: 'FromToTime' },
}))

import WeekDayTimeRow from '../../project-preference/week-day-time-row.vue'

function mount(props = {}) {
  return shallowMount(WeekDayTimeRow, {
    props: {
      modelValue: { enabled: true, fromTime: '10:00 AM', toTime: '06:00 PM' },
      day: 'Monday',
      selectedWorkingDays: ['Monday', 'Tuesday'],
      ...props,
    },
  })
}

describe('WeekDayTimeRow component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('handleToggleRow emits update:modelValue with enabled=true', () => {
    const wrapper = mount()
    wrapper.vm.handleToggleRow(true)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.enabled).toBe(true)
  })

  it('handleToggleRow emits update:modelValue with enabled=false', () => {
    const wrapper = mount()
    wrapper.vm.handleToggleRow(false)
    expect(wrapper.emitted('update:modelValue')[0][0].enabled).toBe(false)
  })

  it('handleChange emits update:modelValue merging existing modelValue', () => {
    const wrapper = mount()
    wrapper.vm.handleChange({ fromTime: '08:00 AM' })
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.fromTime).toBe('08:00 AM')
    expect(emitted.toTime).toBe('06:00 PM')
  })
})
