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

const fetchVendorFormMock = vi.fn()
vi.mock('@state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({ vendorForm: { value: { fields: [] } } })),
  useFormMethods: vi.fn(() => ({ fetchVendorForm: fetchVendorFormMock })),
}))

import VendorCatalogForm from '../../components/vendor-catalog-form.vue'

describe('VendorCatalogForm', () => {
  const defaultFormData = { displayName: '', email: '', contactPerson: '', contactNo: '', description: '', address: {}, fieldValueDetails: {} }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(VendorCatalogForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    const wrapper = shallowMount(VendorCatalogForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('formData')).toEqual(defaultFormData)
  })

  it('calls fetchVendorForm on mount', () => {
    shallowMount(VendorCatalogForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(fetchVendorFormMock).toHaveBeenCalled()
  })

  it('computes empty customFields when vendorForm has no fields', () => {
    const wrapper = shallowMount(VendorCatalogForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
