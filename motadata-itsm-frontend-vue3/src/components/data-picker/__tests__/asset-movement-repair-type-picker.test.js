import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  repairedTypeOptions: () => [
    { key: 'repaired', text: 'Repaired' },
    { key: 'replaced', text: 'Replaced' },
  ],
}))

import AssetMovementRepairTypePicker from '@components/data-picker/asset-movement-repair-type-picker.vue'

describe('AssetMovementRepairTypePicker', () => {
  it('renders and has options', () => {
    const w = mount(AssetMovementRepairTypePicker)
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.options).toHaveLength(2)
    expect(w.vm.$.setupState.unassignedValue).toBeNull()
  })

  it('options contain repaired key', () => {
    const w = mount(AssetMovementRepairTypePicker)
    const keys = w.vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('repaired')
  })

  it('options contain replaced key', () => {
    const w = mount(AssetMovementRepairTypePicker)
    const keys = w.vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('replaced')
  })

  it('options are deep clones (not reference to originals)', () => {
    const w1 = mount(AssetMovementRepairTypePicker)
    const w2 = mount(AssetMovementRepairTypePicker)
    expect(w1.vm.$.setupState.options).not.toBe(w2.vm.$.setupState.options)
  })

  it('first option has correct text', () => {
    const w = mount(AssetMovementRepairTypePicker)
    expect(w.vm.$.setupState.options[0].text).toBe('Repaired')
  })
})
