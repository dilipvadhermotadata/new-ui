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
vi.mock('@constants', () => ({ default: { ASSET_SOFTWARE: 'asset_software' } }))
vi.mock('@/modules/asset/asset-api', () => ({
  bulkUpdateApi: vi.fn(() => Promise.resolve({ failed: [] })),
  updateApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@/modules/asset-management/components/mandatory-software/../../api/mandatory-software-api', () => ({
  getMandatoryAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))
vi.mock('@/modules/asset/helpers/asset-type', () => ({ getAssetTypeRestFromModule: { asset_software: 'software' } }))
vi.mock('@/data/search', () => ({ transformSearchCriteriaForServer: vi.fn((m, q) => q) }))

import MandatorySoftwareContainer from '@/modules/asset-management/components/mandatory-software/mandatory-software-container.vue'

describe('MandatorySoftwareContainer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(MandatorySoftwareContainer, {
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders AddMandatorySoftwareDrawer', () => {
    expect(wrapper.findComponent({ name: 'AddMandatorySoftwareDrawer' }).exists()).toBe(true)
  })

  it('renders ExcludedComputerDrawer', () => {
    expect(wrapper.findComponent({ name: 'ExcludedComputerDrawer' }).exists()).toBe(true)
  })

  it('refreshList calls excludedListRef.refresh', () => {
    wrapper.vm.excludedListRef = { refresh: vi.fn() }
    wrapper.vm.refreshList()
    expect(wrapper.vm.excludedListRef.refresh).toHaveBeenCalled()
  })
})
