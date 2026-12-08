import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import BytesPicker from '@components/data-picker/bytes-picker.vue'

describe('BytesPicker', () => {
  const wrap = (props = {}) =>
    mount(BytesPicker, {
      props: { modelValue: 0, ...props },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('converts GB to display value', () => {
    const w = wrap({ modelValue: 1073741824, unit: 'gb' })
    expect(w.vm.$.setupState.convertedValue).toBe(1)
  })

  it('converts MB to display value', () => {
    const w = wrap({ modelValue: 1048576, unit: 'mb' })
    expect(w.vm.$.setupState.convertedValue).toBe(1)
  })

  it('returns raw value for unknown unit', () => {
    const w = wrap({ modelValue: 100, unit: 'bytes' })
    expect(w.vm.$.setupState.convertedValue).toBe(100)
  })

  it('returns 0 for default modelValue (0)', () => {
    const w = wrap({ unit: 'gb' })
    expect(w.vm.$.setupState.convertedValue).toBe(0)
  })

  it('emits update:modelValue with bytes on handleChange', () => {
    const w = wrap({ unit: 'gb' })
    w.vm.$.setupState.handleChange(2)
    expect(w.emitted('update:modelValue')[0][0]).toBe(2 * 1024 * 1024 * 1024)
  })

  it('emits MB value correctly', () => {
    const w = wrap({ unit: 'mb' })
    w.vm.$.setupState.handleChange(5)
    expect(w.emitted('update:modelValue')[0][0]).toBe(5 * 1024 * 1024)
  })

  it('does not emit for NaN input', () => {
    const w = wrap({ unit: 'gb' })
    w.vm.$.setupState.handleChange('abc')
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('shows unit label when hideUnitSelection is false', () => {
    const w = wrap({ hideUnitSelection: false, unit: 'gb' })
    expect(w.text()).toContain('gb')
  })

  it('hides unit label when hideUnitSelection is true', () => {
    const w = wrap({ hideUnitSelection: true, unit: 'gb' })
    expect(w.text()).not.toContain('gb')
  })
})
