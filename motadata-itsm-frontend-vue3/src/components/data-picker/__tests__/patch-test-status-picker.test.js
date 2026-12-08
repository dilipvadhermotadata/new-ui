import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/patch/helpers/options-map', () => ({
  patchTestStatusOptions: () => [
    { key: 'passed', text: 'Passed' },
    { key: 'failed', text: 'Failed' },
  ],
}))

import PatchTestStatusPicker from '@components/data-picker/patch-test-status-picker.vue'

describe('PatchTestStatusPicker', () => {
  const wrap = (props = {}) => mount(PatchTestStatusPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has unassignedValue of null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('generates options from patchTestStatusOptions', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 'passed', text: 'Passed' })
  })
})
