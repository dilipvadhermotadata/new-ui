import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: { value: {} },
  }),
}))

vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    template: '<div />',
    props: ['moduleName', 'serviceCatalogId', 'selectable', 'searchable', 'fetchFn'],
  },
}))

import AssetSelectionContainer from '../asset-selection-container.vue'

describe('AssetSelectionContainer', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountComp = (props = {}) =>
    shallowMount(AssetSelectionContainer, {
      props: { sourceModuleName: 'change', ...props },
    })

  const findList = (wrapper) => wrapper.findComponent({ name: 'AssetSelectionList' })

  it('renders the asset selection list', () => {
    const wrapper = mountComp()
    expect(findList(wrapper).exists()).toBe(true)
  })

  it('defaults serviceCatalogId to undefined', () => {
    const wrapper = mountComp()
    expect(wrapper.props('serviceCatalogId')).toBeUndefined()
  })

  it('forwards serviceCatalogId to the asset selection list', () => {
    const wrapper = mountComp({ serviceCatalogId: 55 })
    expect(findList(wrapper).props('serviceCatalogId')).toBe(55)
  })

  it('leaves serviceCatalogId undefined on the list when no catalog is in play', () => {
    const wrapper = mountComp()
    expect(findList(wrapper).props('serviceCatalogId')).toBeUndefined()
  })

  it('keeps forwarding the catalog id when the asset sub-module changes', async () => {
    const wrapper = mountComp({ serviceCatalogId: 77 })
    wrapper.vm.$.setupState.assetModuleName = 'asset_software'
    await wrapper.vm.$nextTick()
    const list = findList(wrapper)
    expect(list.props('moduleName')).toBe('asset_software')
    expect(list.props('serviceCatalogId')).toBe(77)
  })
})
