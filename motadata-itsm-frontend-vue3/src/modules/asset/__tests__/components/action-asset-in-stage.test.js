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
const mockBulkUpdateApi = vi.fn().mockResolvedValue({ failed: [] })
const mockBulkPermanentDeleteApi = vi.fn().mockResolvedValue({})

vi.mock('@modules/asset/asset-api', () => ({
  searchAssetsApi: (...args) => mockSearchAssetsApi(...args),
  bulkUpdateApi: (...args) => mockBulkUpdateApi(...args),
  bulkPermanentDeleteApi: (...args) => mockBulkPermanentDeleteApi(...args),
}))

vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeRestFromModule: { asset_hardware: 'asset_hardware', cmdb: 'cmdb' },
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriaForServer: vi.fn().mockReturnValue({ paramName: 'inReview', value: true }),
}))

vi.mock('@components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    template: '<div />',
    props: ['moduleName', 'fetchFn', 'selectable', 'searchable', 'hiddenColumns', 'linkable'],
  },
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    ASSET: 'asset',
  },
}))

import AssetInStage from '../../components/action-menu-items/asset-in-stage.vue'

describe('AssetInStage', () => {
  let wrapper

  const defaultProps = {
    moduleName: 'asset_hardware',
    show: false,
  }

  const createWrapper = (props = {}) => {
    return shallowMount(AssetInStage, {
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
    expect(wrapper.vm.$options.name).toBe('AssetInStage')
  })

  it('renders FlotoDrawer', () => {
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('processingCMDB is false initially', () => {
    expect(wrapper.vm.processingCMDB).toBe(false)
  })

  it('processingDelete is false initially', () => {
    expect(wrapper.vm.processingDelete).toBe(false)
  })

  it('selectedItems is empty initially', () => {
    expect(wrapper.vm.selectedItems).toEqual([])
  })

  it('titleName is asset_in_stage for non-cmdb module', () => {
    expect(wrapper.vm.titleName).toBe('asset_in_stage')
  })

  it('titleName is ci_in_stage for cmdb module', () => {
    wrapper = createWrapper({ moduleName: 'cmdb' })
    expect(wrapper.vm.titleName).toBe('ci_in_stage')
  })

  it('setSelectedItems updates selectedItems', () => {
    wrapper.vm.setSelectedItems([{ id: 1 }])
    expect(wrapper.vm.selectedItems).toEqual([{ id: 1 }])
  })

  it('hideDrawer emits update:show false and resets items', () => {
    wrapper.vm.selectedItems = [{ id: 1 }]
    wrapper.vm.hideDrawer()
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
    expect(wrapper.vm.selectedItems).toEqual([])
  })

  it('handleDelete returns early if processingDelete is true', async () => {
    wrapper.vm.processingDelete = true
    await wrapper.vm.handleDelete()
    expect(mockBulkPermanentDeleteApi).not.toHaveBeenCalled()
  })

  it('handleDelete calls bulkPermanentDeleteApi and emits refresh', async () => {
    mockBulkPermanentDeleteApi.mockResolvedValue({})
    wrapper.vm.selectedItems = [{ id: 10 }, { id: 11 }]
    await wrapper.vm.handleDelete()
    expect(mockBulkPermanentDeleteApi).toHaveBeenCalledWith('asset_hardware', [10, 11])
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('handleAddToCmdb returns early if processingCMDB is true', async () => {
    wrapper.vm.processingCMDB = true
    await wrapper.vm.handleAddToCmdb()
    expect(mockBulkUpdateApi).not.toHaveBeenCalled()
  })

  it('handleAddToCmdb calls bulkUpdateApi and emits refresh', async () => {
    mockBulkUpdateApi.mockResolvedValue({ failed: [] })
    wrapper.vm.selectedItems = [{ id: 5 }]
    await wrapper.vm.handleAddToCmdb()
    expect(mockBulkUpdateApi).toHaveBeenCalled()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('handleAddToCmdb emits bulk-update-error when items fail', async () => {
    mockBulkUpdateApi.mockResolvedValue({ failed: [{ id: 5 }] })
    wrapper.vm.selectedItems = [{ id: 5 }]
    await wrapper.vm.handleAddToCmdb()
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
  })

  it('passes linkable=false so staged assets cannot be opened from the list', () => {
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.props('linkable')).toBe(false)
  })

  it('passes linkable=false for cmdb stage list too', () => {
    wrapper = createWrapper({ moduleName: 'cmdb' })
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.props('linkable')).toBe(false)
  })

  it('fetchAssetFn calls searchAssetsApi', async () => {
    const criterias = { quals: [] }
    await wrapper.vm.fetchAssetFn('asset_hardware', criterias, 10, 0)
    expect(mockSearchAssetsApi).toHaveBeenCalledWith('asset_hardware', criterias, 10, 0)
  })
})
