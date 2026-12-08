import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: vi.fn(() => ({ formatCurrency: vi.fn((price) => String(price)) })),
}))
vi.mock('@/modules/asset-management/components/manage-product-vendor.vue/../../api/product-vendor-api', () => ({
  getProductVendorsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteProductVendorApi: vi.fn(() => Promise.resolve()),
  updateProductVendorApi: vi.fn(() => Promise.resolve({})),
  createProductVendorApi: vi.fn(() => Promise.resolve({})),
}))

import ProductVendorList from '@/modules/asset-management/components/manage-product-vendor.vue/product-vendor-list.vue'

describe('ProductVendorList', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ProductVendorList, {
      props: { type: 'vendor', defaultItem: {}, disabled: false },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoCrudContainer as-table', () => {
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.exists()).toBe(true)
  })

  it('tableColumns contains vendorId key for vendor type', () => {
    const cols = wrapper.vm.tableColumns.map((c) => c.key)
    expect(cols).toContain('vendorId')
  })

  it('tableColumns includes actions when not disabled', () => {
    const cols = wrapper.vm.tableColumns.map((c) => c.key)
    expect(cols).toContain('actions')
  })

  it('tableColumns excludes actions when disabled=true', async () => {
    await wrapper.setProps({ disabled: true })
    const cols = wrapper.vm.tableColumns.map((c) => c.key)
    expect(cols).not.toContain('actions')
  })
})
