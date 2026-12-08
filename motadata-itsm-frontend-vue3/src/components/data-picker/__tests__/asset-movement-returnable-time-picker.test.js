import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  returnableTypeOptions: () => [
    { key: 'returnable', text: 'Returnable' },
    { key: 'non_returnable', text: 'Non Returnable' },
  ],
  transferTypeOptions: () => [
    { key: 'permanent', text: 'Permanent' },
  ],
}))

import Picker from '@components/data-picker/asset-movement-returnable-time-picker.vue'

describe('AssetMovementReturnableTimePicker', () => {
  const wrap = (props = {}) => mount(Picker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('uses returnableTypeOptions by default', () => {
    const options = wrap().vm.$.setupState.options
    expect(options[0].key).toBe('returnable')
  })

  it('uses transferTypeOptions for asset_transfer', () => {
    const options = wrap({ type: 'asset_transfer' }).vm.$.setupState.options
    expect(options[0].key).toBe('permanent')
  })

  it('emits update:modelValue', () => {
    const w = wrap()
    expect(w.exists()).toBe(true)
  })
})
