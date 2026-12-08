import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/patch/helpers/options-map', () => ({
  patchSeverityOptions: () => [
    { key: 'critical', text: 'Critical' },
    { key: 'important', text: 'Important' },
  ],
}))

import PatchSeverityPicker from '@components/data-picker/patch-severity-picker.vue'

describe('PatchSeverityPicker', () => {
  const wrap = (props = {}) => mount(PatchSeverityPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has unassignedValue of null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('generates options from patchSeverityOptions', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 'critical', text: 'Critical' })
  })
})
