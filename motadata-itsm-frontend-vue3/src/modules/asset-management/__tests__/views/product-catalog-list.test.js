import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@constants', () => ({ default: { ASSET: 'asset', PRODUCT: 'product', PRODUCTVENDOR: 'productvendor' } }))
vi.mock('@/state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => ({ availableModules: ['asset'] })),
}))
vi.mock('../../components/product-catalog-form.vue', () => ({ default: { template: '<div />', name: 'ProductCatalogForm' } }))
vi.mock('../../components/manage-product-vendor.vue/product-vendor-list.vue', () => ({ default: { template: '<div />', name: 'ProductVendorList' } }))
vi.mock('@/components/data-picker/product-type-picker.vue', () => ({ default: { template: '<div />', name: 'ProductTypePicker' } }))
vi.mock('@/components/data-picker/manufacturer-picker.vue', () => ({ default: { template: '<div />', name: 'ManufacturerPicker' } }))
vi.mock('../../components/product-depreciation/product-depriciation-drawer.vue', () => ({ default: { template: '<div />', name: 'ProductDepreciationDrawer' } }))
vi.mock('../../api/product-catalog-api', () => ({
  getProductCatalogsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteProductCatalogApi: vi.fn(() => Promise.resolve()),
  updateProductCatalogApi: vi.fn(() => Promise.resolve({})),
  createProductCatalogApi: vi.fn(() => Promise.resolve({})),
}))

import ProductCatalogList from '../../views/product-catalog-list.vue'

describe('ProductCatalogList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ProductCatalogList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('searchTerm starts as empty string', () => {
    const wrapper = shallowMount(ProductCatalogList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('disabled prop defaults to false', () => {
    const wrapper = shallowMount(ProductCatalogList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.disabled).toBe(false)
  })

  it('hasAssetModule returns true when ASSET is available', () => {
    const wrapper = shallowMount(ProductCatalogList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.hasAssetModule).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(ProductCatalogList, {
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('displayName')
    expect(keys).toContain('productType')
    expect(keys).toContain('manufacturer')
  })
})
