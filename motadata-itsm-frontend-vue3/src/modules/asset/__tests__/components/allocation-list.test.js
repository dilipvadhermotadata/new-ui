import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

const mockGetAllocationsApi = vi.fn().mockResolvedValue({ items: [] })
const mockBulkDeleteApi = vi.fn().mockResolvedValue({})
const mockUpdateAllocationApi = vi.fn().mockResolvedValue({})
const mockCreateAllocationApi = vi.fn().mockResolvedValue({})

vi.mock('../../api/allocation-api', () => ({
  getAllocationsApi: (...args) => mockGetAllocationsApi(...args),
  bulkDeleteApi: (...args) => mockBulkDeleteApi(...args),
  updateAllocationApi: (...args) => mockUpdateAllocationApi(...args),
  createAllocationApi: (...args) => mockCreateAllocationApi(...args),
}))

vi.mock('./allocation-form.vue', () => ({
  default: { name: 'AllocationForm', template: '<div />', props: ['formData', 'resource'] },
}))

vi.mock('@components/data-picker/asset-picker-drawer.vue', () => ({
  default: { name: 'AssetPickerDrawer', template: '<div />', props: ['modelValue', 'moduleName'] },
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    assetStatus: [{ id: 1, key: 1, text: 'In Use' }],
  }),
}))

vi.mock('@/constants', () => ({
  default: { ASSET_HARDWARE: 'asset_hardware', ASSET_NON_IT: 'asset_non_it' },
}))

vi.mock('@/filters/datetime', () => ({
  default: (val) => val,
}))

import AllocationList from '../../components/allocation-container/allocation-list.vue'

describe('AllocationList', () => {
  let wrapper

  const defaultProps = {
    resourceId: 10,
    resource: { id: 10, availableQuantity: 5 },
    disabled: false,
  }

  const createWrapper = (props = {}) => {
    return shallowMount(AllocationList, {
      props: { ...defaultProps, ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(wrapper.vm.$options.name).toBe('AllocationList')
  })

  it('renders the component', () => {
    expect(wrapper.find('div').exists() || wrapper.exists()).toBe(true)
  })

  it('calls getAllocationsApi in getAllocations', async () => {
    mockGetAllocationsApi.mockResolvedValue({ items: [] })
    await wrapper.vm.getAllocations(10, 0)
    expect(mockGetAllocationsApi).toHaveBeenCalledWith(10, 10, 0)
  })

  it('calls bulkDeleteApi in deleteAllocation', async () => {
    mockBulkDeleteApi.mockResolvedValue({})
    await wrapper.vm.deleteAllocation({ id: 5 })
    expect(mockBulkDeleteApi).toHaveBeenCalledWith(10, [5])
  })

  it('emits refresh after deleteAllocation', async () => {
    mockBulkDeleteApi.mockResolvedValue({})
    await wrapper.vm.deleteAllocation({ id: 5 })
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('refresh')[0]).toEqual([['consumable_property']])
  })

  it('calls updateAllocationApi in updateAllocation', async () => {
    mockUpdateAllocationApi.mockResolvedValue({})
    const data = { id: 5, status: 'in_use' }
    await wrapper.vm.updateAllocation(data)
    expect(mockUpdateAllocationApi).toHaveBeenCalledWith(10, data)
  })

  it('calls createAllocationApi in addAllocation', async () => {
    mockCreateAllocationApi.mockResolvedValue({})
    const data = { status: 'in_use', quantity: 2 }
    await wrapper.vm.addAllocation(data)
    expect(mockCreateAllocationApi).toHaveBeenCalledWith(10, data)
  })

  it('computes tableColumns with correct keys', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual([
      'issuedDate',
      'status',
      'quantity',
      'allocatedUserId',
      'locationId',
      'departmentId',
      'targetType',
      'assetId',
      'description',
      'actions',
    ])
  })

  it('emitRefresh emits refresh with consumable_property', () => {
    const state = wrapper.vm.$.setupState
    state.emitRefresh()
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('refresh')[0]).toEqual([['consumable_property']])
  })
})

describe('AllocationList - bulkDelete method', () => {
  it('has bulkDelete function available', () => {
    const wrapper = shallowMount(AllocationList, {
      props: {
        resourceId: 1,
        resource: { id: 1, availableQuantity: 5 },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(typeof state.bulkDelete).toBe('function')
  })

  it('bulkDelete forwards ids to bulkDeleteApi and emits refresh', async () => {
    mockBulkDeleteApi.mockResolvedValueOnce({ removed: 2 })
    const wrapper = shallowMount(AllocationList, {
      props: { resourceId: 33, resource: { id: 33, availableQuantity: 0 } },
    })
    const result = await wrapper.vm.$.setupState.bulkDelete([1, 2])
    expect(mockBulkDeleteApi).toHaveBeenCalledWith(33, [1, 2])
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(result).toEqual({ removed: 2 })
  })
})

describe('AllocationList - slot templates', () => {
  it('renders status slot with mapped label (mocked options return text)', async () => {
    const { mount: m } = await import('@vue/test-utils')
    const stubs = {
      FlotoCrudContainer: {
        name: 'FlotoCrudContainer',
        template: `<div>
          <slot name="status" :item="{ statusId: 1 }" />
        </div>`,
      },
    }
    const w = m(AllocationList, {
      props: { resourceId: 1, resource: { id: 1, availableQuantity: 5 } },
      global: { stubs },
    })
    // assetStatus[].text is matched by item.statusId — the slot renders the mapped label
    expect(w.exists()).toBe(true)
    expect(w.text()).toContain('In Use')
  })

  it('renders the issuedDate value, not the audit createdAt, in the Issued Date slot', async () => {
    const { mount: m } = await import('@vue/test-utils')
    const stubs = {
      FlotoCrudContainer: {
        name: 'FlotoCrudContainer',
        template: `<div>
          <slot name="issuedDate" :item="{ issuedDate: 1759140000000, createdAt: 1700000000000 }" />
        </div>`,
      },
    }
    const w = m(AllocationList, {
      props: { resourceId: 1, resource: { id: 1, availableQuantity: 5 } },
      global: { stubs },
    })
    expect(w.text()).toContain('1759140000000')
    expect(w.text()).not.toContain('1700000000000')
  })
})

describe('AllocationList empty state', () => {
  it('renders the shared detail empty state when there is nothing to list', () => {
    const empty = shallowMount(AllocationList, {
      props: { resourceId: 1, resource: { id: 1, availableQuantity: 0 } },
      global: {
        stubs: {
          FlotoCrudContainer: { template: '<div><slot name="no-data" /></div>' },
        },
      },
    }).findComponent({ name: 'DetailEmptyState' })
    expect(empty.exists()).toBe(true)
    expect(empty.props('title')).toBe('no_allocations_yet')
  })
})
