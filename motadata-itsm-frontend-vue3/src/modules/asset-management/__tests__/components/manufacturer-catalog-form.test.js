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

import ManufacturerCatalogForm from '../../components/manufacturer-catalog-form.vue'

describe('ManufacturerCatalogForm', () => {
  const defaultFormData = { displayName: '', description: '' }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(ManufacturerCatalogForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    const wrapper = shallowMount(ManufacturerCatalogForm, {
      props: { formData: defaultFormData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('formData')).toEqual(defaultFormData)
  })

  it('renders with populated formData', () => {
    const formData = { displayName: 'Dell', description: 'Dell manufacturer' }
    const wrapper = shallowMount(ManufacturerCatalogForm, {
      props: { formData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('formData').displayName).toBe('Dell')
  })
})
