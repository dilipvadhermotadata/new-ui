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

const mockSearchAssetsApi = vi.fn().mockResolvedValue({ items: [] })
const mockReconcileAssetApi = vi.fn().mockResolvedValue({})

vi.mock('@modules/asset/asset-api', () => ({
  searchAssetsApi: (...args) => mockSearchAssetsApi(...args),
  reconcileAssetApi: (...args) => mockReconcileAssetApi(...args),
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriaForServer: vi
    .fn()
    .mockReturnValue({ paramName: 'origin', value: 'purchase' }),
}))

vi.mock('@components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    template: '<div />',
    props: [
      'moduleName',
      'fetchFn',
      'selectable',
      'searchable',
      'excludeItemsById',
      'maxAllowedSelection',
      'hideSearchSelector',
    ],
  },
}))

import ReconcileDrawer from '../../components/action-menu-items/reconcile.vue'

describe('ReconcileDrawer', () => {
  let wrapper

  const defaultProps = {
    asset: { id: 101, name: 'Test Asset', displayName: 'Test Asset Display' },
    moduleName: 'asset_hardware',
    show: false,
  }

  const createWrapper = (props = {}) => {
    return shallowMount(ReconcileDrawer, {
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
    expect(wrapper.vm.$options.name).toBe('ReconcileDrawer')
  })

  it('renders FlotoDrawer', () => {
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('processing is false initially', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('selectedItems is empty initially', () => {
    expect(wrapper.vm.selectedItems).toEqual([])
  })

  it('showDrawer is false initially', () => {
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('setSelectedItems updates selectedItems', () => {
    wrapper.vm.setSelectedItems([{ id: 5 }])
    expect(wrapper.vm.selectedItems).toEqual([{ id: 5 }])
  })

  it('hideDrawer emits update:show false and resets state', () => {
    wrapper.vm.selectedItems = [{ id: 5 }]
    wrapper.vm.showDrawer = true
    wrapper.vm.hideDrawer()
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
    expect(wrapper.vm.selectedItems).toEqual([])
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('handleReconcile returns early if processing is true', async () => {
    wrapper.vm.processing = true
    await wrapper.vm.handleReconcile()
    expect(mockReconcileAssetApi).not.toHaveBeenCalled()
  })

  it('handleReconcile calls reconcileAssetApi with selectedItemIds and asset.id', async () => {
    mockReconcileAssetApi.mockResolvedValue({})
    wrapper.vm.selectedItems = [{ id: 50 }]
    await wrapper.vm.handleReconcile()
    expect(mockReconcileAssetApi).toHaveBeenCalledWith('asset_hardware', [50, 101])
  })

  it('handleReconcile emits refresh on success', async () => {
    mockReconcileAssetApi.mockResolvedValue({})
    wrapper.vm.selectedItems = [{ id: 50 }]
    await wrapper.vm.handleReconcile()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('handleReconcile resets processing on error', async () => {
    mockReconcileAssetApi.mockRejectedValue(new Error('fail'))
    wrapper.vm.selectedItems = [{ id: 50 }]
    await wrapper.vm.handleReconcile()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('fetchPurchaseOriginAssets calls searchAssetsApi', async () => {
    const criterias = { quals: [] }
    await wrapper.vm.fetchPurchaseOriginAssets(null, criterias, 10, 0)
    expect(mockSearchAssetsApi).toHaveBeenCalledWith(
      'asset_hardware',
      expect.objectContaining({ quals: expect.any(Array) }),
      10,
      0
    )
  })
})
