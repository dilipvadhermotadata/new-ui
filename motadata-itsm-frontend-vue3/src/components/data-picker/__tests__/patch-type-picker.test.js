import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import PatchTypePicker from '@components/data-picker/patch-type-picker.vue'

describe('PatchTypePicker', () => {
  const wrap = (props = {}) => mount(PatchTypePicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('generates two options: os_patch and third_party', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ text: 'os_patch', key: 'os_patch' })
    expect(opts[1]).toMatchObject({ text: 'third_party', key: 'third_party' })
  })
})
