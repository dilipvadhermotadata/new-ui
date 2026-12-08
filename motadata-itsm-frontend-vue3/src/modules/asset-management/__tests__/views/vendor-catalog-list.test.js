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
vi.mock('../../components/vendor-catalog-form.vue', () => ({ default: { template: '<div />', name: 'VendorCatalogForm' } }))
vi.mock('../../components/manage-product-vendor.vue/product-vendor-list.vue', () => ({ default: { template: '<div />', name: 'ProductVendorList' } }))
vi.mock('../../api/vendor-catalog-api', () => ({
  getVendorCatalogsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteVendorCatalogApi: vi.fn(() => Promise.resolve()),
  updateVendorCatalogApi: vi.fn(() => Promise.resolve({})),
  createVendorCatalogApi: vi.fn(() => Promise.resolve({})),
}))

import VendorCatalogList from '../../views/vendor-catalog-list.vue'

describe('VendorCatalogList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(VendorCatalogList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('searchTerm starts as empty string', () => {
    const wrapper = shallowMount(VendorCatalogList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('vendorDefaultItem has address property', () => {
    const wrapper = shallowMount(VendorCatalogList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.vendorDefaultItem).toHaveProperty('address')
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(VendorCatalogList, {
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('displayName')
    expect(keys).toContain('email')
    expect(keys).toContain('actions')
  })
})
