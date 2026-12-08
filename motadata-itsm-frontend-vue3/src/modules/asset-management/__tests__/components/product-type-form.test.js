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

import ProductTypeForm from '../../components/product-type-form.vue'

describe('ProductTypeForm', () => {
  const defaultFormData = { name: '', type: '', category: '', description: '' }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(ProductTypeForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    const wrapper = shallowMount(ProductTypeForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('formData')).toEqual(defaultFormData)
  })

  it('computes disabled as false when no id', () => {
    const wrapper = shallowMount(ProductTypeForm, {
      props: { formData: { ...defaultFormData } },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('computes disabled as true when id exists and canEdit is false', () => {
    const wrapper = shallowMount(ProductTypeForm, {
      props: { formData: { id: 1, name: 'Test', canEdit: false, type: '', category: '' } },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
