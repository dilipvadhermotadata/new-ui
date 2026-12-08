import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('moment', () => {
  const m = () => ({
    year: () => 2026,
  })
  m.default = m
  return { default: m }
})

import YearPicker from '@components/data-picker/year-picker.vue'

describe('YearPicker', () => {
  const wrap = (props = {}) =>
    mount(YearPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('generates 11 year options (current + 10)', () => {
    const w = wrap()
    expect(w.vm.$.setupState.options).toHaveLength(11)
  })

  it('starts from current year', () => {
    const w = wrap()
    expect(w.vm.$.setupState.options[0]).toEqual({ text: '2026', value: 2026 })
  })

  it('ends at current year + 10', () => {
    const w = wrap()
    const opts = w.vm.$.setupState.options
    expect(opts[opts.length - 1]).toEqual({ text: '2036', value: 2036 })
  })

  it('currentValue reflects modelValue', () => {
    const w = wrap({ modelValue: 2028 })
    expect(w.vm.$.setupState.currentValue).toBe(2028)
  })

  it('emits update:modelValue when currentValue set', () => {
    const w = wrap({ modelValue: 2026 })
    w.vm.$.setupState.currentValue = 2030
    expect(w.emitted('update:modelValue')[0][0]).toBe(2030)
  })
})
