import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/editor/font-family', () => ({
  DEFAULT_FONT_FAMILY: [
    { name: 'Arial', value: 'Arial' },
    { name: 'Courier', value: 'Courier New' },
  ],
}))

import FontFamilyPicker from '@components/data-picker/font-family-picker.vue'

describe('FontFamilyPicker', () => {
  const wrap = (props = {}) => mount(FontFamilyPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('options start with Default entry', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts[0]).toEqual({ text: 'Default', key: 'Default' })
  })

  it('options include font family entries', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts).toHaveLength(3)
    expect(opts[1]).toEqual({ text: 'Arial', key: 'Arial' })
    expect(opts[2]).toEqual({ text: 'Courier', key: 'Courier New' })
  })
})
