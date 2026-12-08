import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/computer/helpers/options-map', () => ({
  osPlatformOptions: () => [],
}))

vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  movementStatusOptions: () => [
    { key: 'in_transit', text: 'In Transit' },
    { key: 'delivered', text: 'Delivered' },
  ],
}))

import MovementStatusPicker from '@components/data-picker/movement-status-picker.vue'

describe('MovementStatusPicker', () => {
  const wrap = () => mount(MovementStatusPicker)

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('generates options from movementStatusOptions', () => {
    expect(wrap().vm.$.setupState.options).toHaveLength(2)
  })

  it('has unassignedValue as null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })
})
