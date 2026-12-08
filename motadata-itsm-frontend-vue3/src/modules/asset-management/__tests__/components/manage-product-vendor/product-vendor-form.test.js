import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import ProductVendorForm from '@/modules/asset-management/components/manage-product-vendor.vue/product-vendor-form.vue'

describe('ProductVendorForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ProductVendorForm, {
      props: { formData: { vendorId: null, productId: null, price: null, currencyId: null, taxRate: null }, type: 'vendor' },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts type=vendor prop', () => {
    expect(wrapper.props('type')).toBe('vendor')
  })

  it('renders vendor picker when type=vendor', () => {
    const vendorItems = wrapper.findAllComponents({ name: 'VendorPicker' })
    expect(vendorItems.length).toBeGreaterThan(0)
  })

  it('does not show product picker when type=vendor', () => {
    const items = wrapper.findAllComponents({ name: 'ProductPicker' })
    // ProductPicker appears with v-if type==='product', so none visible
    const visible = items.filter((i) => i.isVisible())
    expect(visible.length).toBe(0)
  })

  it('renders FlotoFormItem components', () => {
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(items.length).toBeGreaterThan(0)
  })
})
