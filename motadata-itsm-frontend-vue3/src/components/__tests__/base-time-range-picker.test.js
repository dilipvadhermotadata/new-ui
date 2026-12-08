import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `d:${v}` }))
// Only the range resolver is stubbed — the option list stays real, since this suite
// guards what the list may and may not contain.
vi.mock('@/modules/dashboard/helpers/data-filters', async (importOriginal) => ({
  ...(await importOriginal()),
  getDateRangeFromOption: vi.fn(() => ({ startDate: 1000, endDate: 2000 })),
}))

import TimeRangePicker from '../_base-time-range-picker.vue'

const stubs = {
  MDropdown: { template: '<div><slot name="trigger" /><slot name="menu" /></div>' },
  MButton: { template: '<button :disabled="$attrs.disabled"><slot /></button>' },
  MIcon: { template: '<i />' },
  MMenu: { template: '<ul><slot /></ul>' },
  MMenuItem: { template: '<li><slot /></li>' },
  MInput: {
    props: ['modelValue'],
    template:
      '<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
  },
  FlotoFormItem: { template: '<div><slot /></div>' },
  FlotoDatePicker: {
    props: ['modelValue'],
    template:
      '<input type="number" :value="modelValue" @input="$emit(\'update:modelValue\', Number($event.target.value))" />',
  },
}

const mountPicker = (modelValue = { timeType: 'last_7_days', startDate: 10, endDate: 20 }) =>
  mount(TimeRangePicker, { props: { modelValue }, global: { stubs } })

const rangeButtons = (w) => w.findAll('.db-time__option')

describe('TimeRangePicker', () => {
  it('never offers custom as a quick range', () => {
    const texts = rangeButtons(mountPicker()).map((b) => b.text())
    expect(texts.length).toBeGreaterThan(0)
    expect(texts).not.toContain('custom')
  })

  it('emits the preset with its resolved window', async () => {
    const w = mountPicker()
    await rangeButtons(w)[0].trigger('click')
    expect(w.emitted('change')[0][0]).toEqual({
      timeType: 'today',
      startDate: 1000,
      endDate: 2000,
    })
  })

  it('does not re-emit the already selected preset', async () => {
    const w = mountPicker({ timeType: 'today', startDate: 10, endDate: 20 })
    await rangeButtons(w)[0].trigger('click')
    expect(w.emitted('change')).toBeUndefined()
  })

  it('filters the list by search term', async () => {
    const w = mountPicker()
    await w.find('input:not([type])').setValue('week')
    expect(rangeButtons(w).length).toBeGreaterThan(0)
    rangeButtons(w).forEach((b) => expect(b.text()).toContain('week'))
  })

  it('applies an absolute range as timeType custom', async () => {
    const w = mountPicker()
    await w.find('#db-time-from input').setValue(1000)
    await w.find('#db-time-to input').setValue(2000)
    await w.find('#apply-time-range-btn').trigger('click')
    expect(w.emitted('change')[0][0]).toEqual({
      timeType: 'custom',
      startDate: 1000,
      endDate: 2000,
    })
  })

  it('refuses an inverted absolute range', async () => {
    const w = mountPicker()
    await w.find('#db-time-from input').setValue(2000)
    await w.find('#db-time-to input').setValue(1000)
    expect(w.find('#apply-time-range-btn').attributes('disabled')).toBeDefined()
    await w.find('#apply-time-range-btn').trigger('click')
    expect(w.emitted('change')).toBeUndefined()
  })

  it('labels an unnamed window with its dates', () => {
    const w = mountPicker({ timeType: 'custom', startDate: 10, endDate: 20 })
    expect(w.find('.db-pill__label').text()).toBe('d:10 - d:20')
  })
})
