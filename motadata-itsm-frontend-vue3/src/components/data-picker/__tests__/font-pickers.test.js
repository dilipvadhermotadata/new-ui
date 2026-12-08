import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/editor/font-family', () => ({
  DEFAULT_FONT_FAMILY: [
    { name: 'Arial', value: 'Arial' },
    { name: 'Times New Roman', value: 'Times New Roman' },
  ],
}))

vi.mock('@/editor/font-size', () => ({
  DEFAULT_FONT_SIZES: ['12px', '14px', '16px', '18px'],
}))

import FontFamilyPicker from '@components/data-picker/font-family-picker.vue'
import FontSizePicker from '@components/data-picker/font-size-picker.vue'

describe('FontFamilyPicker', () => {
  it('renders without errors', () => {
    expect(mount(FontFamilyPicker).exists()).toBe(true)
  })

  it('includes Default option + font families', () => {
    const options = mount(FontFamilyPicker).vm.$.setupState.options
    expect(options[0]).toEqual({ text: 'Default', key: 'Default' })
    expect(options).toHaveLength(3)
  })
})

describe('FontSizePicker', () => {
  it('renders without errors', () => {
    expect(mount(FontSizePicker).exists()).toBe(true)
  })

  it('includes Default option + sizes', () => {
    const options = mount(FontSizePicker).vm.$.setupState.options
    expect(options[0]).toEqual({ text: 'Default', key: 'Default' })
    expect(options).toHaveLength(5)
  })
})
