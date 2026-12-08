import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    CURRENT_DATE_VALUE: '__current_date__',
    CURRENT_DATE_TODAY: 'today',
  },
}))

import DatetimeValueInput from '@components/data-picker/datetime-value-input.vue'

describe('DatetimeValueInput', () => {
  const wrap = (props = {}) =>
    mount(DatetimeValueInput, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('starts with current_date when modelValue is CURRENT_DATE_VALUE', () => {
    const w = wrap({ modelValue: '__current_date__' })
    expect(w.vm.$.setupState.dateType).toBe('current_date')
  })

  it('starts with custom when modelValue is a normal value', () => {
    const w = wrap({ modelValue: 1234567890 })
    expect(w.vm.$.setupState.dateType).toBe('custom')
  })

  it('has 2 dateTypeOptions', () => {
    const w = wrap()
    expect(w.vm.$.setupState.dateTypeOptions).toHaveLength(2)
  })

  it('emits CURRENT_DATE_VALUE when dateType set to current_date', () => {
    const w = wrap({ modelValue: 0 })
    w.vm.$.setupState.dateType = 'current_date'
    expect(w.emitted('update:modelValue')[0][0]).toBe('__current_date__')
  })

  it('emits 0 when dateType set to custom', () => {
    const w = wrap({ modelValue: '__current_date__' })
    w.vm.$.setupState.dateType = 'custom'
    expect(w.emitted('update:modelValue')[0][0]).toBe(0)
  })
})
