import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
// Only the range resolver is stubbed. The option lists stay real — this suite exists to
// guard their contents and ordering, so mocking them would leave it asserting the mock.
vi.mock('../../helpers/data-filters', async (importOriginal) => ({
  ...(await importOriginal()),
  getDateRangeFromOption: vi.fn(() => ({ startDate: 1000, endDate: 2000 })),
}))

import LocationTimeFilter from '../location-time-filter.vue'
import { getDateRangeFromOption } from '../../helpers/data-filters'

const stubs = {
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
  },
  FlotoFormItem: { template: '<div><slot /></div>' },
  FlotoDropdownPicker: {
    props: ['modelValue', 'options'],
    template:
      '<select :data-options="JSON.stringify(options)"><option v-for="o in options" :key="o.key" :value="o.key">{{ o.text }}</option></select>',
  },
  FlotoDatePicker: { template: '<input />' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MButton: { template: '<button><slot /></button>' },
}

const mountFilter = (overrides = {}) =>
  mount(LocationTimeFilter, {
    props: {
      modelValue: { timeType: 'today', autorefreshMin: 0 },
      ...overrides,
    },
    global: { stubs },
  })

describe('LocationTimeFilter — date preset dropdown (TFS-35660)', () => {
  it('exposes last_week option', () => {
    const w = mountFilter()
    const picker = w.findAll('select')[0]
    const opts = JSON.parse(picker.attributes('data-options'))
    expect(opts.find((o) => o.key === 'last_week')).toBeDefined()
  })

  it('exposes last_month option', () => {
    const w = mountFilter()
    const picker = w.findAll('select')[0]
    const opts = JSON.parse(picker.attributes('data-options'))
    expect(opts.find((o) => o.key === 'last_month')).toBeDefined()
  })

  it('places last_week and last_month between this_month and custom', () => {
    const w = mountFilter()
    const picker = w.findAll('select')[0]
    const opts = JSON.parse(picker.attributes('data-options'))
    const keys = opts.map((o) => o.key)
    const idxThisMonth = keys.indexOf('this_month')
    const idxLastWeek = keys.indexOf('last_week')
    const idxLastMonth = keys.indexOf('last_month')
    const idxCustom = keys.indexOf('custom')
    expect(idxThisMonth).toBeLessThan(idxLastWeek)
    expect(idxLastWeek).toBeLessThan(idxLastMonth)
    expect(idxLastMonth).toBeLessThan(idxCustom)
  })

  it('routes last_week through getDateRangeFromOption helper on apply', async () => {
    getDateRangeFromOption.mockClear()
    const w = mountFilter({ modelValue: { timeType: 'last_week', autorefreshMin: 0 } })
    await w.find('form').trigger('submit')
    expect(getDateRangeFromOption).toHaveBeenCalledWith('last_week')
  })

  it('routes last_month through getDateRangeFromOption helper on apply', async () => {
    getDateRangeFromOption.mockClear()
    const w = mountFilter({ modelValue: { timeType: 'last_month', autorefreshMin: 0 } })
    await w.find('form').trigger('submit')
    expect(getDateRangeFromOption).toHaveBeenCalledWith('last_month')
  })
})
