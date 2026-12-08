import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_software', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

const mockSearchAssetsApi = vi.fn().mockResolvedValue({ items: [] })
const mockConsolidateSoftwareApi = vi.fn().mockResolvedValue({})

vi.mock('@modules/asset/asset-api', () => ({
  searchAssetsApi: (...args) => mockSearchAssetsApi(...args),
  consolidateSoftwareApi: (...args) => mockConsolidateSoftwareApi(...args),
}))

vi.mock('@components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    template: '<div />',
    props: ['moduleName', 'searchable', 'selectable', 'skipInit', 'excludeItemsById', 'fetchFn'],
    methods: { refresh: vi.fn() },
  },
}))

vi.mock('../../components/action-menu-items/consolidate/software-asset-item.vue', () => ({
  default: {
    name: 'SoftwareAssetItem',
    template: '<div />',
    props: ['asset', 'moduleName', 'isPrimary'],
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

import Consolidate from '../../components/action-menu-items/consolidate/consolidate.vue'

describe('Consolidate', () => {
  let wrapper

  const defaultProps = {
    selectedItems: [
      { id: 1, name: 'Software A' },
      { id: 2, name: 'Software B' },
    ],
    moduleName: 'asset_software',
    show: false,
  }

  const createWrapper = (props = {}) => {
    return shallowMount(Consolidate, {
      props: { ...defaultProps, ...props },
      global: {
        renderStubDefaultSlot: false,
        stubs: {
          AssetSelectionList: {
            name: 'AssetSelectionList',
            template: '<div />',
            methods: { refresh: vi.fn() },
          },
        },
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDrawer', () => {
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.exists()).toBe(true)
  })

  it('initializes primary from first selectedItem', () => {
    expect(wrapper.vm.primary).toEqual({ id: 1, name: 'Software A' })
  })

  it('initializes secondary from remaining selectedItems', () => {
    expect(wrapper.vm.secondary).toEqual([{ id: 2, name: 'Software B' }])
  })

  it('processing is false initially', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('selectedItemIds computed includes primary and secondary ids', () => {
    expect(wrapper.vm.selectedItemIds).toEqual([1, 2])
  })

  it('makePrimary swaps item to primary and adds old primary to secondary', () => {
    const itemB = { id: 2, name: 'Software B' }
    wrapper.vm.makePrimary(itemB)
    expect(wrapper.vm.primary).toEqual(itemB)
    expect(wrapper.vm.secondary[0]).toEqual({ id: 1, name: 'Software A' })
  })

  it('removeSecondary removes item from secondary', () => {
    wrapper.vm.removeSecondary({ id: 2, name: 'Software B' })
    expect(wrapper.vm.secondary).toEqual([])
  })

  it('addItemsToSecondary appends selected items to secondary', async () => {
    wrapper.vm.selectedSoftwaresToMarkAsSecondary = [{ id: 3, name: 'Software C' }]
    const refreshFn = vi.fn()
    wrapper.vm.addItemsToSecondary(refreshFn)
    await vi.dynamicImportSettled()
    expect(wrapper.vm.secondary).toContainEqual({ id: 2, name: 'Software B' })
    expect(wrapper.vm.secondary).toContainEqual({ id: 3, name: 'Software C' })
  })

  it('getRemainingRequests calls searchAssetsApi', async () => {
    const search = { quals: [] }
    await wrapper.vm.getRemainingRequests(null, search, 10, 0)
    expect(mockSearchAssetsApi).toHaveBeenCalledWith('asset_software', search, 10, 0)
  })

  it('handleConsolidateAsset calls consolidateSoftwareApi and emits done', async () => {
    mockConsolidateSoftwareApi.mockResolvedValue({})
    await wrapper.vm.handleConsolidateAsset()
    expect(mockConsolidateSoftwareApi).toHaveBeenCalledWith(1, [2])
    expect(wrapper.emitted('done')).toBeTruthy()
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })

  it('sets processing=true during consolidate and false after', async () => {
    let resolvePromise
    mockConsolidateSoftwareApi.mockReturnValue(
      new Promise((r) => {
        resolvePromise = r
      })
    )
    wrapper.vm.handleConsolidateAsset()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise({})
    await vi.dynamicImportSettled()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('open() exposed method emits update:show true', () => {
    wrapper.vm.open()
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([true])
  })

  it('emits update:show false when FlotoDrawer emits hide', async () => {
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    await drawer.vm.$emit('hide')
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
  })
})
