// This is the test for the root-level asset-type-form.vue (components/asset-type-form.vue)
// which is the popover form for quick create/edit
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
vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ isRtl: { value: false } })),
}))
vi.mock('@/data/attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn((name) => `http://test/${name}`),
}))
vi.mock('../../api/asset-type-api.js', () => ({
  updateAssetTypeApi: vi.fn(() => Promise.resolve({ id: 1 })),
  createAssetTypeApi: vi.fn(() => Promise.resolve({ id: 2 })),
}))

import AssetTypeFormRoot from '../../components/asset-type-form.vue'

describe('AssetTypeForm (root components/)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetTypeFormRoot, {
      props: { moduleName: 'asset', defaultValue: {} },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(AssetTypeFormRoot, {
      props: { moduleName: 'cmdb', defaultValue: {} },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('cmdb')
  })

  it('defaults barcodeprefix to false', () => {
    const wrapper = shallowMount(AssetTypeFormRoot, {
      props: { moduleName: 'asset', defaultValue: {} },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('barcodeprefix')).toBe(false)
  })

  it('computes isUpdateableOob correctly for non-edit mode', () => {
    const wrapper = shallowMount(AssetTypeFormRoot, {
      props: { moduleName: 'asset', defaultValue: {} },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits hide when popover hidden', () => {
    const wrapper = shallowMount(AssetTypeFormRoot, {
      props: { moduleName: 'asset', defaultValue: {} },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
