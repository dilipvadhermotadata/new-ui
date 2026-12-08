import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/patch/helpers/options-map', () => ({
  patchSourceOptions: () => [
    { key: 'microsoft', text: 'Microsoft' },
    { key: 'linux', text: 'Linux' },
  ],
}))

import PatchSourcePicker from '@components/data-picker/patch-source-picker.vue'

describe('PatchSourcePicker', () => {
  const wrap = (props = {}) => mount(PatchSourcePicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has unassignedValue of null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('generates options from patchSourceOptions', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 'microsoft', text: 'Microsoft' })
  })
})
