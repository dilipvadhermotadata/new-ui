import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('moment', () => {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ]
  const m = (val, fmt) => ({
    format: () => months[val - 1] || 'Unknown',
  })
  m.default = m
  return { default: m }
})

import MonthPicker from '@components/data-picker/month-picker.vue'

describe('MonthPicker', () => {
  const wrap = (props = {}) =>
    mount(MonthPicker, {
      props,
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('generates 12 month options', () => {
    const w = wrap()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(12)
  })

  it('first option is January with value 1', () => {
    const w = wrap()
    const opts = w.vm.$.setupState.options
    expect(opts[0]).toEqual({ text: 'January', value: 1 })
  })

  it('last option is December with value 12', () => {
    const w = wrap()
    const opts = w.vm.$.setupState.options
    expect(opts[11]).toEqual({ text: 'December', value: 12 })
  })

  it('currentValue reflects value prop', () => {
    const w = wrap({ value: 6 })
    expect(w.vm.$.setupState.currentValue).toBe(6)
  })

  it('emits change when currentValue is set', () => {
    const w = wrap({ value: 1 })
    w.vm.$.setupState.currentValue = 3
    expect(w.emitted('change')[0][0]).toBe(3)
  })
})
