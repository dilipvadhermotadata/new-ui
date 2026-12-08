import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import HertzPicker from '@components/data-picker/hertz-picker.vue'

describe('HertzPicker', () => {
  const wrap = (props = {}) =>
    mount(HertzPicker, {
      props: { modelValue: 0, ...props },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('converts GHz to display value', () => {
    const w = wrap({ modelValue: 1000000000, unit: 'ghz' })
    expect(w.vm.$.setupState.convertedValue).toBe(1)
  })

  it('converts MHz to display value', () => {
    const w = wrap({ modelValue: 1000000, unit: 'mhz' })
    expect(w.vm.$.setupState.convertedValue).toBe(1)
  })

  it('returns raw value for unknown unit', () => {
    const w = wrap({ modelValue: 100, unit: 'hz' })
    expect(w.vm.$.setupState.convertedValue).toBe(100)
  })

  it('returns 0 for NaN modelValue', () => {
    const w = wrap({ modelValue: undefined, unit: 'ghz' })
    expect(w.vm.$.setupState.convertedValue).toBe(0)
  })

  it('emits update:modelValue with hertz on handleChange', () => {
    const w = wrap({ unit: 'ghz' })
    w.vm.$.setupState.handleChange(2)
    expect(w.emitted('update:modelValue')[0][0]).toBe(2000000000)
  })

  it('emits change event alongside update:modelValue', () => {
    const w = wrap({ unit: 'mhz' })
    w.vm.$.setupState.handleChange(3)
    expect(w.emitted('change')[0][0]).toBe(3000000)
  })

  it('does not emit for NaN input', () => {
    const w = wrap({ unit: 'ghz' })
    w.vm.$.setupState.handleChange('abc')
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('renders textOnly mode as span', () => {
    const w = wrap({ textOnly: true, modelValue: 2000000000, unit: 'ghz' })
    expect(w.find('span').exists()).toBe(true)
    expect(w.find('span').text()).toBe('2.00')
  })

  it('renders input mode when textOnly is false', () => {
    const w = wrap({ textOnly: false })
    expect(w.find('span').exists()).toBe(false)
  })

  it('shows unit label when hideUnitSelection is false', () => {
    const w = wrap({ hideUnitSelection: false, unit: 'ghz' })
    expect(w.text()).toContain('ghz')
  })

  it('hides unit label when hideUnitSelection is true', () => {
    const w = wrap({ hideUnitSelection: true })
    expect(w.text()).not.toContain('ghz')
  })
})
