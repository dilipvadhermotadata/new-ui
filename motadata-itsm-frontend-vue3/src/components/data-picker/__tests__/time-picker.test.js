import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import TimePicker from '@components/data-picker/time-picker.vue'

describe('TimePicker', () => {
  const wrap = (props = {}) => mount(TimePicker, { props: { modelValue: 0, ...props } })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('converts minutes to display value', () => {
    const w = wrap({ modelValue: 120000, unit: 'minutes' })
    expect(w.vm.$.setupState.convertedValue).toBe(2)
  })

  it('converts hours to display value', () => {
    const w = wrap({ modelValue: 7200000, unit: 'hours' })
    expect(w.vm.$.setupState.convertedValue).toBe(2)
  })

  it('returns raw value for unknown unit', () => {
    const w = wrap({ modelValue: 100, unit: 'ms' })
    expect(w.vm.$.setupState.convertedValue).toBe(100)
  })

  it('emits update:modelValue with milliseconds on handleChange', () => {
    const w = wrap({ unit: 'minutes' })
    w.vm.$.setupState.handleChange(5)
    expect(w.emitted('update:modelValue')[0][0]).toBe(300000)
  })

  it('emits change alongside update:modelValue', () => {
    const w = wrap({ unit: 'hours' })
    w.vm.$.setupState.handleChange(1)
    expect(w.emitted('change')[0][0]).toBe(3600000)
  })

  it('does not emit for NaN input', () => {
    const w = wrap({ unit: 'minutes' })
    w.vm.$.setupState.handleChange('abc')
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('shows unit label when hideUnitSelection is false', () => {
    const w = wrap({ hideUnitSelection: false, unit: 'minutes' })
    expect(w.text()).toContain('minutes')
  })
})
