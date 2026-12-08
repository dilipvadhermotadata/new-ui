import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
const fx = vi.hoisted(() => ({
  fetchAssetForm: vi.fn(),
  fetchAssetTypes: vi.fn(),
  fetchCiTypes: vi.fn(),
  fetchCategories: vi.fn(),
  fetchProductTypes: vi.fn(),
  onLeave: vi.fn(),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route', fullPath: '/test' }),
  onBeforeRouteLeave: fx.onLeave,
}))
const setCurrentModuleMock = vi.fn()
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
    setCurrentModule: setCurrentModuleMock,
  })),
}))
vi.mock('@constants', () => ({
  default: { ASSET_SOFTWARE: 'asset_software', ASSET: 'asset', CMDB: 'cmdb' },
}))
vi.mock('@/state/form/helpers', () => ({
  useFormMethods: vi.fn(() => ({ fetchAssetForm: fx.fetchAssetForm })),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeMethods: vi.fn(() => ({ fetchAssetTypes: fx.fetchAssetTypes })),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeMethods: vi.fn(() => ({ fetchCiTypes: fx.fetchCiTypes })),
}))
vi.mock('@/state/category/helpers', () => ({
  useCategoryMethods: vi.fn(() => ({ fetchCategories: fx.fetchCategories })),
}))
vi.mock('@/state/product-type/helpers', () => ({
  useProductTypeMethods: vi.fn(() => ({ fetchProductTypes: fx.fetchProductTypes })),
}))
vi.mock('../../composables/useInitAssetManagement', () => ({
  useInitAssetManagement: vi.fn(() => vi.fn()),
}))

import Main from '../../views/main.vue'

const globalConfig = {
  plugins: [createPinia()],
  mocks: {
    $route: { fullPath: '/test', params: {}, query: {}, meta: {}, name: 'test-route' },
  },
  stubs: { FlotoModule: true, RouterView: true },
}

describe('Main (AssetManagementModule) view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(Main, { global: globalConfig })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls setCurrentModule with asset-management', () => {
    shallowMount(Main, { global: globalConfig })
    expect(setCurrentModuleMock).toHaveBeenCalledWith('asset-management')
  })

  describe('onBeforeRouteLeave refresh rules', () => {
    const leave = (name) => {
      shallowMount(Main, { global: globalConfig })
      const guard = fx.onLeave.mock.calls.at(-1)[0]
      const next = vi.fn()
      guard({}, { name }, next)
      expect(next).toHaveBeenCalledTimes(1)
    }

    it('refreshes software categories when leaving software-category routes', () => {
      leave('asset-software-category-list')
      expect(fx.fetchCategories).toHaveBeenCalledWith('asset_software')
      expect(fx.fetchAssetTypes).not.toHaveBeenCalled()
      expect(fx.fetchProductTypes).not.toHaveBeenCalled()
    })

    it('refreshes asset form and asset types when leaving assettype routes', () => {
      leave('create-assettype')
      expect(fx.fetchAssetForm).toHaveBeenCalledTimes(1)
      expect(fx.fetchAssetTypes).toHaveBeenCalledTimes(1)
      expect(fx.fetchCiTypes).not.toHaveBeenCalled()
    })

    it('refreshes asset form and ci types when leaving citype routes', () => {
      leave('edit-citype')
      expect(fx.fetchAssetForm).toHaveBeenCalledTimes(1)
      expect(fx.fetchCiTypes).toHaveBeenCalledTimes(1)
      expect(fx.fetchAssetTypes).not.toHaveBeenCalled()
    })

    it('refreshes both type lists when leaving a -asset-type route', () => {
      leave('cmdb-asset-type')
      expect(fx.fetchAssetTypes).toHaveBeenCalled()
      expect(fx.fetchCiTypes).toHaveBeenCalled()
      expect(fx.fetchAssetForm).toHaveBeenCalledTimes(2)
    })

    it('refreshes product types when leaving product-type routes', () => {
      leave('product-type-list')
      expect(fx.fetchProductTypes).toHaveBeenCalledTimes(1)
    })

    it('fetches nothing for unrelated routes but still continues', () => {
      leave('asset-list')
      expect(fx.fetchCategories).not.toHaveBeenCalled()
      expect(fx.fetchAssetForm).not.toHaveBeenCalled()
      expect(fx.fetchProductTypes).not.toHaveBeenCalled()
    })
  })
})
