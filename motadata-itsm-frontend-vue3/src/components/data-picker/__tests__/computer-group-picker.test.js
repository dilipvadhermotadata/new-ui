import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/patch-management/patch-management-api', () => ({
  getComputerGroupsApi: vi.fn().mockResolvedValue({ items: [] }),
}))

import ComputerGroupPicker from '@components/data-picker/computer-group-picker.vue'

describe('ComputerGroupPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}) => mount(ComputerGroupPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has correct default props', () => {
    const w = wrap()
    expect(w.props('textOnly')).toBe(false)
    expect(w.props('disabled')).toBe(false)
    expect(w.props('multiple')).toBe(true)
  })

  it('has unassignedValue of 0', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBe(0)
  })

  it('transformComputerGroup maps items with key=id', () => {
    const w = wrap()
    const result = w.vm.$.setupState.transformComputerGroup({
      items: [{ id: 10, name: 'Group X' }],
    })
    expect(result[0]).toMatchObject({ id: 10, key: 10 })
  })
})
