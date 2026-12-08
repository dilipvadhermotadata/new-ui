import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('@/components/schedule/daily-input.vue', () => ({
  default: { name: 'DailyInput', template: '<div />' },
}))
vi.mock('@/components/schedule/weekly-input.vue', () => ({
  default: { name: 'WeeklyInput', template: '<div />' },
}))
vi.mock('@/components/schedule/monthly-input.vue', () => ({
  default: { name: 'MonthlyInput', template: '<div />' },
}))
vi.mock('@/components/schedule/once-input.vue', () => ({
  default: { name: 'OnceInput', template: '<div />' },
}))
vi.mock('@/components/schedule/interval-input.vue', () => ({
  default: { name: 'IntervalInput', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import UserImportScheduleTab from '../user-import-schedule-tab.vue'

const defaultProps = {
  formData: {
    enabledSchedule: true,
    frequency: 'daily',
  },
}

describe('UserImportScheduleTab', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(UserImportScheduleTab, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('scheduleFrequencyOptions contains expected keys', () => {
    const wrapper = shallowMount(UserImportScheduleTab, { props: defaultProps })
    const keys = wrapper.vm.scheduleFrequencyOptions.map((o) => o.key)
    expect(keys).toContain('once')
    expect(keys).toContain('daily')
    expect(keys).toContain('weekly')
    expect(keys).toContain('monthly')
  })

  it('scheduleFrequencyOptions contains hourly as interval', () => {
    const wrapper = shallowMount(UserImportScheduleTab, { props: defaultProps })
    const hourly = wrapper.vm.scheduleFrequencyOptions.find((o) => o.key === 'interval')
    expect(hourly.text).toBe('hourly')
  })

  it('onFrequencyChange seeds hours unit when switching to interval', () => {
    const formData = { enabledSchedule: true, frequency: 'daily' }
    const wrapper = shallowMount(UserImportScheduleTab, { props: { formData } })
    wrapper.vm.onFrequencyChange('interval')
    expect(formData.frequency).toBe('interval')
    expect(formData.timeIntervalUnit).toBe('hours')
  })

  it('onFrequencyChange keeps an existing unit and ignores other types', () => {
    const formData = { frequency: 'interval', timeIntervalUnit: 'days' }
    const wrapper = shallowMount(UserImportScheduleTab, { props: { formData } })
    wrapper.vm.onFrequencyChange('interval')
    expect(formData.timeIntervalUnit).toBe('days')
    const other = { frequency: 'once' }
    const w2 = shallowMount(UserImportScheduleTab, { props: { formData: other } })
    w2.vm.onFrequencyChange('weekly')
    expect(other.timeIntervalUnit).toBeUndefined()
  })

  it('renders IntervalInput only for interval frequency', () => {
    const wrapper = shallowMount(UserImportScheduleTab, {
      props: { formData: { frequency: 'interval', timeIntervalUnit: 'hours' } },
    })
    expect(wrapper.findComponent({ name: 'IntervalInput' }).exists()).toBe(true)
  })

  it('accepts formData with frequency prop', () => {
    const wrapper = shallowMount(UserImportScheduleTab, { props: defaultProps })
    expect(wrapper.props('formData').frequency).toBe('daily')
  })
})
