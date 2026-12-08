import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: { moduleName: 'asset', type: 'assettype' }, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({ myAllowedModules: { value: ['admin.asset_management'] } })),
}))
vi.mock('@/constants', () => ({ default: { ASSET: 'asset', CMDB: 'cmdb' } }))
vi.mock('@/data/recursive', () => ({ searchRecursive: vi.fn(() => []), collapseAll: vi.fn(() => []) }))
vi.mock('@/state/asset-type/api', () => ({ getAssetsApi: vi.fn(() => Promise.resolve([])) }))
vi.mock('@/state/ci-type/api', () => ({ getCITypeApi: vi.fn(() => Promise.resolve([])) }))
vi.mock('@/modules/organization/tenant-prefrences-api', () => ({ getTenantPrefrencesApi: vi.fn(() => Promise.resolve({})) }))
vi.mock('../../api/asset-type-api.js', () => ({
  removeAssetTypeApi: vi.fn(() => Promise.resolve()),
  updateAssetTypesApi: vi.fn(() => Promise.resolve([])),
  createAssetTypesApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@/components/sortable/hierarchy-explorer.vue', () => ({ default: { template: '<div />', name: 'HierarchyExplorer' } }))
vi.mock('../../components/asset-type-item.vue', () => ({ default: { template: '<div />', name: 'AssetTypeItem' } }))
vi.mock('../../components/asset-type-form.vue', () => ({ default: { template: '<div />', name: 'AssetTypeForm' } }))
vi.mock('../../components/asset-config-drawer.vue', () => ({ default: { template: '<div />', name: 'AssetConfigDrawer' } }))

import AssetTypeList from '../../views/asset-type-list.vue'

describe('AssetTypeList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AssetTypeList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads moduleName from route query', () => {
    const wrapper = shallowMount(AssetTypeList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.moduleName).toBe('asset')
  })

  it('reads type from route query', () => {
    const wrapper = shallowMount(AssetTypeList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.type).toBe('assettype')
  })

  it('sortable defaults to true', () => {
    const wrapper = shallowMount(AssetTypeList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.sortable).toBe(true)
  })

  it('data initializes as empty array', () => {
    const wrapper = shallowMount(AssetTypeList, {
      global: { plugins: [createPinia()] },
    })
    expect(Array.isArray(wrapper.vm.data)).toBe(true)
  })
})
