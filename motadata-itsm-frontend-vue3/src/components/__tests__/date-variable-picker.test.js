import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

import DateVariablePicker from '@components/date-variable-picker.vue'

describe('DateVariablePicker', () => {
  const wrap = (props = {}) =>
    mount(DateVariablePicker, {
      props: { options: [{ text: 'Today', key: 'today' }, { text: 'Yesterday', key: 'yesterday' }], ...props },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('initializes timeType as empty when no modelValue', () => {
    const w = wrap()
    expect(w.vm.$.setupState.timeType).toBe('')
  })

  it('initializes timeType from lowercase modelValue', () => {
    const w = wrap({ modelValue: 'today' })
    expect(w.vm.$.setupState.timeType).toBe('today')
  })

  it('initializes timeType as custom for non-lowercase-start value', () => {
    const w = wrap({ modelValue: '2024-01-01' })
    expect(w.vm.$.setupState.timeType).toBe('custom')
  })

  it('emits change and update:modelValue on handleValueChange with non-custom', () => {
    const w = wrap()
    w.vm.$.setupState.handleValueChange('today')
    expect(w.emitted('change')?.[0]).toEqual(['today'])
    expect(w.emitted('update:modelValue')?.[0]).toEqual(['today'])
  })

  it('shows FlotoDatePicker when timeType is custom', async () => {
    const w = wrap({ modelValue: '2024-01-01' })
    expect(w.vm.$.setupState.timeType).toBe('custom')
    expect(w.findComponent({ name: 'FlotoFormItem' }).exists()).toBe(true)
  })

  it('does not show FlotoDatePicker when timeType is not custom', () => {
    const w = wrap({ modelValue: 'today' })
    expect(w.findComponent({ name: 'FlotoDatePicker' }).exists()).toBe(false)
  })

  it('emits selected on handleSelected', () => {
    const w = wrap()
    w.vm.$.setupState.handleSelected({ key: 'today', text: 'Today' })
    expect(w.emitted('selected')?.[0]).toEqual([{ key: 'today', text: 'Today' }])
  })
})
