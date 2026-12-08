import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/patch/helpers/options-map', () => ({
  patchStatusOptions: () => [
    { key: 'installed', text: 'Installed' },
    { key: 'missing', text: 'Missing' },
  ],
}))

import PatchStatusPicker from '@components/data-picker/patch-status-picker.vue'

describe('PatchStatusPicker', () => {
  const wrap = (props = {}) => mount(PatchStatusPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has unassignedValue of null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('generates options from patchStatusOptions', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 'installed', text: 'Installed' })
  })
})
