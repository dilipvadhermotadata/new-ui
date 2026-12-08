import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  assetMovementTypeOptions: () => [
    { key: 'permanent', text: 'Permanent' },
    { key: 'temporary', text: 'Temporary' },
  ],
}))

import AssetMovementTypePicker from '@components/data-picker/asset-movement-type-picker.vue'

describe('AssetMovementTypePicker', () => {
  const wrap = () => mount(AssetMovementTypePicker)

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('generates options from assetMovementTypeOptions', () => {
    expect(wrap().vm.$.setupState.options).toHaveLength(2)
  })

  it('has unassignedValue as null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('options contain permanent key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('permanent')
  })

  it('options contain temporary key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('temporary')
  })

  it('options text values match mock data', () => {
    const texts = wrap().vm.$.setupState.options.map((o) => o.text)
    expect(texts).toContain('Permanent')
    expect(texts).toContain('Temporary')
  })
})
