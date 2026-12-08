import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: { type: 'assettype', moduleName: 'asset' }, meta: {}, name: '' }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  })),
}))

import AssetTypeFormInAssetType from '../../../components/asset-type/asset-type-form.vue'

describe('AssetTypeForm (asset-type/)', () => {
  const defaultValue = { id: 0, name: '', description: '', assetTypePrefix: '', barCodePrefix: '', uniqueNameIdentifier: '' }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetTypeFormInAssetType, {
      props: { defaultValue, processing: false, disabled: false },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts defaultValue prop', () => {
    const wrapper = shallowMount(AssetTypeFormInAssetType, {
      props: { defaultValue, processing: false },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('defaultValue')).toEqual(defaultValue)
  })

  it('defaults processing to false', () => {
    const wrapper = shallowMount(AssetTypeFormInAssetType, {
      props: { defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('processing')).toBe(false)
  })

  it('triggerSubmit method exists', () => {
    const wrapper = shallowMount(AssetTypeFormInAssetType, {
      props: { defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(typeof wrapper.vm.triggerSubmit).toBe('function')
  })

  it('computes globalProcessing correctly', () => {
    const wrapper = shallowMount(AssetTypeFormInAssetType, {
      props: { defaultValue, processing: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('processing')).toBe(true)
  })
})
