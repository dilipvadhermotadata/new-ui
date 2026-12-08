import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: { moduleName: 'asset' }, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@constants', () => ({
  default: { CMDB: 'cmdb', ASSET: 'asset', ASSET_GROUP: 'asset_group' },
}))
vi.mock('@/data/search', () => ({ transformSearchCriteriaForServer: vi.fn(() => ({})) }))
vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))
vi.mock('../../api/asset-group-api', () => ({
  getAssetGroupsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteAssetGroupApi: vi.fn(() => Promise.resolve()),
  updateAssetGroupApi: vi.fn(() => Promise.resolve({})),
  createAssetGroupApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('../../components/asset-group-form.vue', () => ({
  default: { template: '<div />', name: 'AssetGroupForm' },
}))
vi.mock('@/components/relation/asset-selection-container.vue', () => ({
  default: { template: '<div />', name: 'AssetSelectionContainer' },
}))
vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: { template: '<div />', name: 'AssetList' },
}))

import AssetGroupList from '../../views/asset-group-list.vue'

describe('AssetGroupList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AssetGroupList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('uses moduleName from route query', () => {
    const wrapper = shallowMount(AssetGroupList, {
      global: { plugins: [createPinia()] },
    })
    // moduleName is read from route.query.moduleName = 'asset'
    expect(wrapper.vm.type).toBe('asset')
  })

  it('initializes searchTerm as empty string', () => {
    const wrapper = shallowMount(AssetGroupList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('initializes currentSelectedItemId as null', () => {
    const wrapper = shallowMount(AssetGroupList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.currentSelectedItemId).toBeNull()
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(AssetGroupList, {
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('actions')
  })
})
