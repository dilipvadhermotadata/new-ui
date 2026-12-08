import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/patch/helpers/options-map', () => ({
  patchApprovalStatusOptions: () => [
    { key: 'approved', text: 'Approved' },
    { key: 'rejected', text: 'Rejected' },
  ],
}))

import PatchApprovalStatusPicker from '@components/data-picker/patch-approval-status-picker.vue'

describe('PatchApprovalStatusPicker', () => {
  const wrap = (props = {}) => mount(PatchApprovalStatusPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has unassignedValue of null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('generates options from patchApprovalStatusOptions', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 'approved', text: 'Approved' })
  })
})
