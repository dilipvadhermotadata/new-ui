import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ tc: (k) => k, __t: (k) => k }),
}))
vi.mock('lodash/findIndex', () => ({
  default: (arr, pred) => arr.findIndex((i) => i.day === pred.day),
}))
vi.mock('lodash/range', () => ({
  default: (start, end) => Array.from({ length: end - start }, (_, i) => start + i),
}))
vi.mock('moment', () => {
  const m = vi.fn((val) => ({
    format: (fmt) => {
      if (fmt === 'dddd') return 'Monday'
      return val
    },
    locale: () => ({ format: () => 'Monday' }),
  }))
  return { default: m }
})
vi.mock('../../project-preference/week-day-time-row.vue', () => ({
  default: {
    template: '<tr />',
    name: 'WeekDayRow',
    props: ['modelValue', 'day', 'selectedWorkingDays'],
  },
}))

import WeekDaysTime from '../../project-preference/week-days-time.vue'

function mount(props = {}) {
  return shallowMount(WeekDaysTime, {
    props: {
      modelValue: [{ day: 'Monday', enabled: true, fromTime: '10:00 AM', toTime: '06:00 PM' }],
      selectedWorkingDays: ['Monday'],
      ...props,
    },
  })
}

describe('WeekDaysTime component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('getValueForDay returns matching day entry', () => {
    const wrapper = mount()
    const val = wrapper.vm.getValueForDay('Monday')
    expect(val.enabled).toBe(true)
  })

  it('getValueForDay returns empty object for unknown day', () => {
    const wrapper = mount()
    const val = wrapper.vm.getValueForDay('Sunday')
    expect(val).toEqual({})
  })

  it('updateValueForDay emits update:modelValue with new day when not found', () => {
    const wrapper = mount()
    wrapper.vm.updateValueForDay('Sunday', { enabled: true })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.some((d) => d.day === 'Sunday')).toBe(true)
  })

  it('updateValueForDay updates existing day entry', () => {
    const wrapper = mount()
    wrapper.vm.updateValueForDay('Monday', { enabled: false })
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    const monday = emitted.find((d) => d.day === 'Monday')
    expect(monday.enabled).toBe(false)
  })
})
