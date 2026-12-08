import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/editor/font-size', () => ({
  DEFAULT_FONT_SIZES: ['10px', '12px', '14px', '16px'],
}))

import FontSizePicker from '@components/data-picker/font-size-picker.vue'

describe('FontSizePicker', () => {
  const wrap = (props = {}) => mount(FontSizePicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('options start with Default entry', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts[0]).toEqual({ text: 'Default', key: 'Default' })
  })

  it('options include all font sizes', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts).toHaveLength(5)
    expect(opts[1]).toEqual({ text: '10px', key: '10px' })
    expect(opts[4]).toEqual({ text: '16px', key: '16px' })
  })
})
