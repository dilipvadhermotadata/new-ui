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
vi.mock('@/modules/asset-management/api/asset-ci-unique-idetifier-api', () => ({
  getAssetCiUniqeIdentifiersApi: vi.fn(() => Promise.resolve({ items: [] })),
  createAssetCiUniqeIdentifierApi: vi.fn(() => Promise.resolve({ id: 1 })),
  updateAssetCiUniqeIdentifierApi: vi.fn(() => Promise.resolve({})),
  removeAssetCiUniqeIdentifireApi: vi.fn(() => Promise.resolve({})),
  getUniqeIdentifierSupportDataApi: vi.fn(() => Promise.resolve([])),
  bulkUpdateUniqueIdentifierApi: vi.fn(() => Promise.resolve()),
}))

import AssetCiUniqueIdentifierTab from '../../../components/asset-type/asset-ci-unique-identifier-tab.vue'

describe('AssetCiUniqueIdentifierTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetCiUniqueIdentifierTab, {
      props: { moduleName: 'asset', resourceId: 1 },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(AssetCiUniqueIdentifierTab, {
      props: { moduleName: 'cmdb', resourceId: 1 },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('cmdb')
  })

  it('accepts resourceId prop', () => {
    const wrapper = shallowMount(AssetCiUniqueIdentifierTab, {
      props: { moduleName: 'asset', resourceId: 42 },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('resourceId')).toBe(42)
  })
})
