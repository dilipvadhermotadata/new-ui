import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/vulnerability/helpers/options-map', () => ({
  vulnApprovalStatusOptions: () => [
    { key: 'approved', value: 'approved', text: 'Approved' },
    { key: 'declined', value: 'declined', text: 'Declined' },
  ],
}))

import VulnApprovalStatusPicker from '@components/data-picker/vuln-approval-status-picker.vue'

describe('VulnApprovalStatusPicker', () => {
  const wrap = (props = {}) => mount(VulnApprovalStatusPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has unassignedValue of null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('generates options from vulnApprovalStatusOptions', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 'approved', text: 'Approved' })
    expect(opts[1]).toMatchObject({ key: 'declined', text: 'Declined' })
  })
})
