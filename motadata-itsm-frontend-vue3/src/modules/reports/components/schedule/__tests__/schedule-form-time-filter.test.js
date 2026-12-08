import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ attachmentPassword: { value: '' } }),
}))
vi.mock('@/utils/password', () => ({ getEncryptedPassword: (v) => v }))
vi.mock('@/components/export-format.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/components/schedule/daily-input.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/components/schedule/weekly-input.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/components/schedule/monthly-input.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/components/schedule/once-input.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../cron-input.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@/components/password-input.vue', () => ({ default: { template: '<div />' } }))

import ScheduleForm from '../schedule-form.vue'

const stubs = {
  FlotoFormItem: { template: '<div><slot /></div>' },
  FlotoDropdownPicker: {
    props: ['modelValue', 'options'],
    template: '<select :data-options="JSON.stringify(options)"></select>',
  },
  FlotoEstimatedTimePicker: { template: '<input />' },
  FlotoDatePicker: { template: '<input />' },
  FlotoTechnicianPicker: { template: '<div />' },
  FlotoTechnicianGroupPicker: { template: '<div />' },
  FlotoTagsPicker: { template: '<div />' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MRadioGroup: { template: '<div />' },
  MSwitch: { template: '<div />' },
  MIcon: { template: '<i />' },
}

const mountForm = (modelOverrides = {}) =>
  mount(ScheduleForm, {
    props: {
      modelValue: {
        name: '',
        emails: [],
        exportFormat: 'pdf',
        passwordProtected: false,
        protectedPassword: '',
        dateFilterType: 'today',
        type: 'attachment',
        userIds: [],
        groupIds: [],
        frequency: 'daily',
        ...modelOverrides,
      },
      report: {},
      moduleName: 'report',
      resetForm: vi.fn(),
    },
    global: { stubs },
  })

describe('ScheduleForm — date preset dropdown (TFS-35660)', () => {
  it('exposes last_week in timeFilterOptions', () => {
    const w = mountForm()
    const selects = w.findAll('select')
    const dropdownData = selects.map((s) => JSON.parse(s.attributes('data-options') || '[]')).flat()
    expect(dropdownData.find((o) => o.key === 'last_week')).toBeDefined()
  })

  it('exposes last_month in timeFilterOptions', () => {
    const w = mountForm()
    const selects = w.findAll('select')
    const dropdownData = selects.map((s) => JSON.parse(s.attributes('data-options') || '[]')).flat()
    expect(dropdownData.find((o) => o.key === 'last_month')).toBeDefined()
  })

  it('orders new options between this_year and custom', () => {
    const w = mountForm()
    const selects = w.findAll('select')
    // pick the dropdown that has dateFilter options (contains 'today' key)
    const target = selects
      .map((s) => JSON.parse(s.attributes('data-options') || '[]'))
      .find((opts) => opts.some((o) => o.key === 'today'))
    const keys = target.map((o) => o.key)
    expect(keys.indexOf('this_year')).toBeLessThan(keys.indexOf('last_week'))
    expect(keys.indexOf('last_week')).toBeLessThan(keys.indexOf('last_month'))
    expect(keys.indexOf('last_month')).toBeLessThan(keys.indexOf('custom'))
  })
})
