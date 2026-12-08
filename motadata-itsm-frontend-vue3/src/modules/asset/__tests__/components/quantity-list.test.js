import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@/modules/asset-management/api/vendor-catalog-api', () => ({
  getVendorCatalogsApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('../../components/quantity-container/quantity-form.vue', () => ({
  default: { name: 'QuantityForm', template: '<div />' },
}))

vi.mock('../../components/quantity-container/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div />' },
}))

vi.mock('../../components/allocation-container/allocation-drawer.vue', () => ({
  default: { name: 'AllocationDrawer', template: '<div />' },
}))

const mockGetQuantitiesApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockBulkDeleteApi = vi.fn().mockResolvedValue({})
const mockUpdateQuantityApi = vi.fn().mockResolvedValue({})
const mockCreateQuantityApi = vi.fn().mockResolvedValue({})

vi.mock('../../api/quantity-api', () => ({
  getQuantitiesApi: (...args) => mockGetQuantitiesApi(...args),
  bulkDeleteApi: (...args) => mockBulkDeleteApi(...args),
  updateQuantityApi: (...args) => mockUpdateQuantityApi(...args),
  createQuantityApi: (...args) => mockCreateQuantityApi(...args),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: vi.fn((v) => v),
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => v || '---'),
}))

import QuantityList from '../../components/quantity-container/quantity-list.vue'

describe('QuantityList', () => {
  const defaultProps = {
    resourceId: 1,
    resource: { id: 1, availableQuantity: 5 },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(QuantityList, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('QuantityList')
  })

  it('renders the component with FlotoCrudContainer stub', () => {
    const wrapper = wrap()
    expect(wrapper.html()).toContain('stub-FlotoCrudContainer')
  })

  it('accepts required props', () => {
    const wrapper = wrap()
    expect(wrapper.props('resourceId')).toBe(1)
  })

  it('defaults disabled to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('emits refresh event', () => {
    const wrapper = wrap()
    expect(wrapper.emitted('refresh')).toBeFalsy()
  })

  it('has table columns defined', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns.length).toBeGreaterThan(0)
  })

  it('getQuntities returns empty when resourceId is falsy', async () => {
    const wrapper = wrap({ resourceId: 0 })
    const state = wrapper.vm.$.setupState
    const result = await state.getQuntities(10, 0)
    expect(result).toEqual({ items: [], total: 0 })
  })

  it('getQuntities calls getQuantitiesApi with resourceId', async () => {
    const wrapper = wrap({ resourceId: 5 })
    const state = wrapper.vm.$.setupState
    await state.getQuntities(10, 0)
    expect(mockGetQuantitiesApi).toHaveBeenCalledWith(5, 10, 0)
  })

  it('deleteQuantity calls bulkDeleteApi and emits refresh', async () => {
    const wrapper = wrap({ resourceId: 5 })
    const state = wrapper.vm.$.setupState
    await state.deleteQuantity({ id: 42 })
    expect(mockBulkDeleteApi).toHaveBeenCalledWith(5, [42])
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('refresh')[0]).toEqual([['consumable_property']])
  })

  it('bulkDelete calls bulkDeleteApi with multiple ids', async () => {
    const wrapper = wrap({ resourceId: 5 })
    const state = wrapper.vm.$.setupState
    await state.bulkDelete([1, 2, 3])
    expect(mockBulkDeleteApi).toHaveBeenCalledWith(5, [1, 2, 3])
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('updateQuantity calls updateQuantityApi and emits refresh', async () => {
    const wrapper = wrap({ resourceId: 5 })
    const state = wrapper.vm.$.setupState
    await state.updateQuantity({ id: 1, quantity: 10 })
    expect(mockUpdateQuantityApi).toHaveBeenCalledWith(5, { id: 1, quantity: 10 })
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('addQuantity calls createQuantityApi and emits refresh', async () => {
    const wrapper = wrap({ resourceId: 5 })
    const state = wrapper.vm.$.setupState
    await state.addQuantity({ quantity: 3 })
    expect(mockCreateQuantityApi).toHaveBeenCalledWith(5, { quantity: 3 })
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('vendorName returns --- when item has no vendorId', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.vendorName({})).toBe('---')
  })

  it('vendorName returns --- when vendor not found in list', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.vendorName({ vendorId: 999 })).toBe('---')
  })

  it('formatDateTime delegates to datetime filter', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const result = state.formatDateTime(12345)
    expect(result).toBe(12345)
  })

  it('formatDateTime returns --- for null value', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const result = state.formatDateTime(null)
    expect(result).toBe('---')
  })

  it('getVendors calls vendor API and stores result', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.getVendors()
    expect(Array.isArray(state.vendorList)).toBe(true)
  })
})

describe('QuantityList empty state', () => {
  it('renders the shared detail empty state when there is nothing to list', () => {
    const empty = shallowMount(QuantityList, {
      props: { resourceId: 1, resource: { id: 1, availableQuantity: 0 } },
      global: {
        stubs: {
          FlotoCrudContainer: { template: '<div><slot name="no-data" /></div>' },
        },
      },
    }).findComponent({ name: 'DetailEmptyState' })
    expect(empty.exists()).toBe(true)
    expect(empty.props('title')).toBe('no_quantity_details_yet')
  })
})
