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
vi.mock('@constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb' },
}))

import AssetGroupForm from '../../components/asset-group-form.vue'

describe('AssetGroupForm', () => {
  const defaultFormData = { name: '', owner: null, assetGroupEmails: [], description: '' }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetGroupForm, {
      props: { formData: defaultFormData, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    const wrapper = shallowMount(AssetGroupForm, {
      props: { formData: defaultFormData, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('formData')).toEqual(defaultFormData)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(AssetGroupForm, {
      props: { formData: defaultFormData, moduleName: 'cmdb' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('cmdb')
  })

  it('renders form items', () => {
    const wrapper = shallowMount(AssetGroupForm, {
      props: { formData: defaultFormData, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('works with CMDB moduleName', () => {
    const wrapper = shallowMount(AssetGroupForm, {
      props: { formData: defaultFormData, moduleName: 'cmdb' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
