import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/contracts/contracts-api', () => ({
  getContractsApi: vi.fn().mockResolvedValue({ items: [] }),
}))

import ContractPicker from '@components/data-picker/contract-picker.vue'

describe('ContractPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}) => mount(ContractPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has correct default props', () => {
    const w = wrap()
    expect(w.props('textOnly')).toBe(false)
    expect(w.props('disabled')).toBe(false)
    expect(w.props('immediateSearch')).toBe(false)
  })

  it('has unassignedValue of 0', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBe(0)
  })

  it('transformOptions maps items correctly', () => {
    const w = wrap()
    const result = w.vm.$.setupState.transformOptions({
      items: [{ id: 5, name: 'CON-001', displayName: 'Maintenance', vendorId: 3 }],
    })
    expect(result[0]).toMatchObject({
      text: 'CON-001: Maintenance',
      key: 5,
      vendorId: 3,
      onlyName: 'Maintenance',
    })
  })
})
