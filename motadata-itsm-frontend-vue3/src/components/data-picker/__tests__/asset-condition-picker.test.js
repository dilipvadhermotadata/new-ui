import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/asset/helpers/option-map', () => ({
  assetConditionOptions: () => [
    { key: 'new', text: 'New' },
    { key: 'used', text: 'Used' },
    { key: 'damaged', text: 'Damaged' },
  ],
}))

import AssetConditionPicker from '@components/data-picker/asset-condition-picker.vue'

describe('AssetConditionPicker', () => {
  const wrap = (props = {}) =>
    mount(AssetConditionPicker, {
      props,
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('generates options from assetConditionOptions', () => {
    const w = wrap()
    const options = w.vm.$.setupState.options
    expect(options).toHaveLength(3)
    expect(options[0].key).toBe('new')
  })

  it('deep clones options (each mount returns new array)', () => {
    const w1 = wrap()
    const w2 = wrap()
    const opts1 = w1.vm.$.setupState.options
    const opts2 = w2.vm.$.setupState.options
    expect(opts1).not.toBe(opts2)
    expect(opts1).toEqual(opts2)
  })

  it('has unassignedValue as null', () => {
    const w = wrap()
    expect(w.vm.$.setupState.unassignedValue).toBeNull()
  })
})
