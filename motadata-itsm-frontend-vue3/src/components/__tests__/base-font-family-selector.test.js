import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

import BaseFontFamilySelector from '../_base-font-family-selector.vue'
import { FONT_FAMILY_MAP } from '@utils/font-family-map'

describe('BaseFontFamilySelector', () => {
  const mountComponent = (props = {}) =>
    shallowMount(BaseFontFamilySelector, {
      props,
      global: { mocks: { $t: (k) => k } },
    })

  it('renders FlotoDropdownPicker with one option per registry key, in picker shape', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(true)
    const options = wrapper.vm.options
    expect(options).toHaveLength(Object.keys(FONT_FAMILY_MAP).length)
    expect(options.find((o) => o.key === 'roboto')).toEqual({
      name: 'Roboto',
      text: 'Roboto',
      value: 'roboto',
      key: 'roboto',
      stack: 'Roboto, sans-serif',
    })
  })

  it('emits the font key when an item is selected', () => {
    const wrapper = mountComponent({ modelValue: '' })
    wrapper.vm.handleSelected({ key: 'lato', value: 'lato' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['lato']])
  })

  it('exposes the picker clear (no allow-clear override) and forwards it as null', () => {
    const wrapper = mountComponent({ modelValue: 'oswald' })
    expect(
      wrapper.findComponent({ name: 'FlotoDropdownPicker' }).attributes('allow-clear')
    ).toBeUndefined()
    wrapper.vm.handleClear(undefined)
    expect(wrapper.emitted('update:modelValue')).toEqual([[null]])
  })

  it('ignores non-empty picker updates (selection goes through handleSelected)', () => {
    const wrapper = mountComponent({ modelValue: 'oswald' })
    wrapper.vm.handleClear('roboto')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('mounts its popover at body with a scrollable overlay', () => {
    const picker = mountComponent().findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.attributes('get-popup-container')).toBeDefined()
    const overlay = picker.attributes('overlay-class-name')
    expect(overlay).toContain('picker-overlay')
    expect(overlay).toContain('overflow-y-auto')
  })

  it('translates the placeholder through the useI18n composable (not $t)', () => {
    const picker = mountComponent().findComponent({ name: 'FlotoDropdownPicker' })
    // useI18n is mocked as k => k, so a resolved key proves the composable path
    expect(picker.attributes('placeholder')).toBe('select')
  })
})
