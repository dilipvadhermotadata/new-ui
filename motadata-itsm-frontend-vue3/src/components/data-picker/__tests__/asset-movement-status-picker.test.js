import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  assetMovementStatusOptions: () => [
    { key: 'pending', text: 'Pending' },
    { key: 'approved', text: 'Approved' },
    { key: 'rejected', text: 'Rejected' },
  ],
}))

import AssetMovementStatusPicker from '@components/data-picker/asset-movement-status-picker.vue'

describe('AssetMovementStatusPicker', () => {
  const wrap = () => mount(AssetMovementStatusPicker)

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('generates options from assetMovementStatusOptions', () => {
    expect(wrap().vm.$.setupState.options).toHaveLength(3)
  })

  it('has unassignedValue as null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('options contain pending key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('pending')
  })

  it('options contain approved key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('approved')
  })

  it('options contain rejected key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('rejected')
  })
})
