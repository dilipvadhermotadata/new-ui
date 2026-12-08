import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const mockFetchLeaveTypes = vi.fn()

vi.mock('@/utils/value', () => ({
  getDropdownItemValue: (u) => u.id || u.key || u.value,
}))

vi.mock('@/state/leave-type/helpers', () => ({
  useLeaveTypeComputed: () => ({
    leaveTypeOptions: {
      value: [
        { id: 1, name: 'Sick', text: 'Sick', key: 1, archived: false },
        { id: 2, name: 'Vacation', text: 'Vacation', key: 2, archived: false },
        { id: 3, name: 'Old Type', text: 'Old Type', key: 3, archived: true },
      ],
    },
    isLeaveTypeLoaded: { value: true },
  }),
  useLeaveTypeMethods: () => ({
    fetchLeaveTypes: mockFetchLeaveTypes,
  }),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

vi.mock('@/modules/organization/leave-management/leave-type-api', () => ({
  getLeaveTypesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

import LeaveTypePicker from '@components/data-picker/leave-type-picker.vue'

describe('LeaveTypePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}) => mount(LeaveTypePicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has correct default props', () => {
    const w = wrap()
    expect(w.props('searchable')).toBe(true)
    expect(w.props('mandatory')).toBe(false)
    expect(w.props('validateArchivedValue')).toBe(false)
    expect(w.props('multiple')).toBe(true)
  })

  it('has unassignedValue of 0', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBe(0)
  })

  it('options filters out archived items', () => {
    const w = wrap()
    const opts = w.vm.$.setupState.options
    const archivedInOpts = opts.filter((o) => o.archived && o.id === 3)
    expect(archivedInOpts).toHaveLength(0)
  })

  it('options includes selected archived items as disabled', () => {
    const w = wrap({ modelValue: [3] })
    const opts = w.vm.$.setupState.options
    const item3 = opts.find((o) => o.id === 3)
    expect(item3).toBeDefined()
    expect(item3.disabled).toBe(true)
  })
})
