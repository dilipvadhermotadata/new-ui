import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { mockFetchAssetTypes, mockFetchCiTypes, mockRouterPush, mockCreateAssetTypeApi } =
  vi.hoisted(() => ({
    mockFetchAssetTypes: vi.fn(() => Promise.resolve()),
    mockFetchCiTypes: vi.fn(() => Promise.resolve()),
    mockRouterPush: vi.fn(),
    mockCreateAssetTypeApi: vi.fn(() => Promise.resolve({ id: 10 })),
  }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockRouterPush, replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({
    params: {},
    query: { moduleName: 'asset', type: 'assettype', parentId: '5' },
    meta: {},
    name: 'test-route',
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'edit-asset-type' })) })),
}))
vi.mock('@/constants', () => ({ default: { CMDB: 'cmdb', ASSET: 'asset' } }))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeMethods: vi.fn(() => ({ fetchAssetTypes: mockFetchAssetTypes })),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeMethods: vi.fn(() => ({ fetchCiTypes: mockFetchCiTypes })),
}))
vi.mock('../../../views/asset-type/../../components/asset-type/asset-type-form.vue', () => ({ default: { template: '<div />', name: 'AssetTypeForm' } }))
vi.mock('@/modules/asset-management/api/asset-type-api.js', () => ({
  createAssetTypeApi: mockCreateAssetTypeApi,
}))

import CreateAssetType from '../../../views/asset-type/asset-type-create.vue'

describe('CreateAssetType view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFetchAssetTypes.mockResolvedValue()
    mockFetchCiTypes.mockResolvedValue()
    mockCreateAssetTypeApi.mockResolvedValue({ id: 10 })
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(CreateAssetType, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(CreateAssetType, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('defaultValue is empty object', () => {
    const wrapper = shallowMount(CreateAssetType, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.defaultValue).toEqual({})
  })

  it('force-refreshes asset type store before navigating after create', async () => {
    mockCreateAssetTypeApi.mockResolvedValueOnce({ id: 42 })
    const wrapper = shallowMount(CreateAssetType, {
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.handleCreateAssetType({ name: 'New Sub Type' })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockFetchAssetTypes).toHaveBeenCalledWith({ force: true })
    expect(mockRouterPush).toHaveBeenCalled()
  })

  it('navigates only after store refresh completes', async () => {
    mockCreateAssetTypeApi.mockResolvedValueOnce({ id: 42 })
    let resolveRefresh
    mockFetchAssetTypes.mockReturnValueOnce(new Promise((r) => { resolveRefresh = r }))
    const wrapper = shallowMount(CreateAssetType, {
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.handleCreateAssetType({ name: 'New Sub Type' })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockRouterPush).not.toHaveBeenCalled()
    resolveRefresh()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockRouterPush).toHaveBeenCalled()
  })

  it('does not call fetchCiTypes when moduleName is asset', async () => {
    mockCreateAssetTypeApi.mockResolvedValueOnce({ id: 42 })
    const wrapper = shallowMount(CreateAssetType, {
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.handleCreateAssetType({ name: 'New Sub Type' })
    await new Promise((r) => setTimeout(r, 0))
    expect(mockFetchCiTypes).not.toHaveBeenCalled()
  })
})
