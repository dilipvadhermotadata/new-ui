import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('moment', () => {
  const m = (val) => ({
    month: (month) => ({
      endOf: () => ({
        format: () => {
          const days = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
          return String(days[month])
        },
      }),
    }),
    format: (fmt) => val,
  })
  m.default = m
  return { default: m }
})

import DayPicker from '@components/data-picker/day-picker.vue'

describe('DayPicker', () => {
  const wrap = (props = {}) =>
    mount(DayPicker, {
      props,
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('generates 31 day options when no month specified', () => {
    const w = wrap()
    const options = w.vm.$.setupState.options
    expect(options).toHaveLength(31)
    expect(options[0]).toEqual({ text: '1', value: 1 })
    expect(options[30]).toEqual({ text: '31', value: 31 })
  })

  it('generates 29 day options for February (month=2)', () => {
    const w = wrap({ month: 2 })
    const options = w.vm.$.setupState.options
    expect(options).toHaveLength(29)
  })

  it('generates correct days for month with 30 days', () => {
    const w = wrap({ month: 4 })
    const options = w.vm.$.setupState.options
    expect(options).toHaveLength(30)
  })

  it('currentValue reflects value prop', () => {
    const w = wrap({ value: 15 })
    expect(w.vm.$.setupState.currentValue).toBe(15)
  })

  it('emits change when currentValue is set', () => {
    const w = wrap({ value: 1 })
    w.vm.$.setupState.currentValue = 20
    expect(w.emitted('change')[0][0]).toBe(20)
  })
})
