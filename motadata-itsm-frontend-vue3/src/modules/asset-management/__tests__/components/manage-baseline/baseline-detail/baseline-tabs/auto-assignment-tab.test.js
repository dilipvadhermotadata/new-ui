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
vi.mock('@/constants', () => ({ default: { ASSET: 'asset' } }))
vi.mock('@/utils/table', () => ({ calculateTableHeight: vi.fn(() => 300) }))
vi.mock('@/modules/asset-management/components/manage-baseline/baseline-detail/../../api/manage-baseline-api', () => ({
  getSupportedQualApi: vi.fn(() => Promise.resolve({ qualifications: [] })),
}))
vi.mock('@/modules/asset-management/components/manage-baseline/baseline-detail/../../api/manage-baseline-api', () => ({
  getSupportedQualApi: vi.fn(() => Promise.resolve({ qualifications: [] })),
}))

import AutoAssignmentTab from '@/modules/asset-management/components/manage-baseline/baseline-detail/baseline-tabs/auto-assignment-tab.vue'

describe('AutoAssignmentTab', () => {
  const resource = { id: 1, assetTypeId: 1, enableAutomation: false, qualifications: { groups: [], operators: [] }, execludeAssetIds: [] }

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AutoAssignmentTab, {
      props: { resource, disabled: true },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts required resource prop', () => {
    expect(wrapper.props('resource')).toEqual(resource)
  })

  it('disabled prop passed correctly', () => {
    expect(wrapper.props('disabled')).toBe(true)
  })

  it('renders FlotoForm', () => {
    expect(wrapper.findComponent({ name: 'FlotoForm' }).exists()).toBe(true)
  })
})
