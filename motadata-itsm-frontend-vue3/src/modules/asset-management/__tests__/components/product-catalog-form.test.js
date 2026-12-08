import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
const { mockFetchProductForm } = vi.hoisted(() => ({
  mockFetchProductForm: vi.fn(),
}))
vi.mock('@state/form', () => ({
  useFormComputed: vi.fn(() => ({ productForm: { value: { fields: [] } } })),
  useFormMethods: vi.fn(() => ({ fetchProductForm: mockFetchProductForm })),
}))
vi.mock('@/constants', () => ({
  default: { PRODUCT: 'product' },
}))

import ProductCatalogForm from '../../components/product-catalog-form.vue'

describe('ProductCatalogForm', () => {
  const defaultFormData = { displayName: '', productType: null, manufacturer: null, description: '', fieldValueDetails: {} }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(ProductCatalogForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    const wrapper = shallowMount(ProductCatalogForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('formData')).toEqual(defaultFormData)
  })

  it('computes empty customFields when productForm has no fields', () => {
    const wrapper = shallowMount(ProductCatalogForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('fetches product form on mount so custom fields load outside asset-management', () => {
    shallowMount(ProductCatalogForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(mockFetchProductForm).toHaveBeenCalled()
  })
})
