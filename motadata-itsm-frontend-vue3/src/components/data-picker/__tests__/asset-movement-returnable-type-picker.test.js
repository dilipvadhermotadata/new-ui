import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  returnableTypeOptions: () => [
    { key: 'returnable', text: 'Returnable' },
    { key: 'non_returnable', text: 'Non Returnable' },
  ],
  transferTypeOptions: () => [
    { key: 'permanent', text: 'Permanent Transfer' },
    { key: 'temporary', text: 'Temporary Transfer' },
  ],
}))

import Picker from '@components/data-picker/asset-movement-returnable-type-picker.vue'

describe('AssetMovementReturnableTypePicker', () => {
  const wrap = (props = {}) => mount(Picker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('uses returnableTypeOptions by default', () => {
    expect(wrap().vm.$.setupState.options).toHaveLength(2)
    expect(wrap().vm.$.setupState.options[0].key).toBe('returnable')
  })

  it('uses transferTypeOptions for asset_transfer type', () => {
    const w = wrap({ type: 'asset_transfer' })
    expect(w.vm.$.setupState.options[0].key).toBe('permanent')
  })
})
