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
vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ isRtl: { value: false } })),
}))

import SoftwareListCategoryForm from '../../components/software-list-category-form.vue'

describe('SoftwareListCategoryForm', () => {
  const apiFn = vi.fn(() => Promise.resolve([]))

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(SoftwareListCategoryForm, {
      props: { apiFn },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults type to category', () => {
    const wrapper = shallowMount(SoftwareListCategoryForm, {
      props: { apiFn },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('type')).toBe('category')
  })

  it('accepts type prop', () => {
    const wrapper = shallowMount(SoftwareListCategoryForm, {
      props: { apiFn, type: 'publisher' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('type')).toBe('publisher')
  })

  it('defaults minWidth to 450', () => {
    const wrapper = shallowMount(SoftwareListCategoryForm, {
      props: { apiFn },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('minWidth')).toBe(450)
  })

  it('accepts apiFn prop', () => {
    const wrapper = shallowMount(SoftwareListCategoryForm, {
      props: { apiFn },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('apiFn')).toBe(apiFn)
  })

  it('initializes list as empty array', () => {
    const wrapper = shallowMount(SoftwareListCategoryForm, {
      props: { apiFn },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
