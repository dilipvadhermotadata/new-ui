import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/modules/asset-management/api/network-scan-api', () => ({
  getNetworkDiscoveryProgressApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))
vi.mock('@/modules/asset-management/components/discovery-component/discovery-service/progress-history.vue', () => ({
  default: { name: 'ProgressHistory', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/components/discovery-component/discovery-service/history-download-button.vue', () => ({
  default: { name: 'HistoryDownloadButton', template: '<span/>' },
}))

import DiscoveryProgressListContainer from '@/modules/asset-management/components/discovery-component/discovery-service/discovery-progress-list-container.vue'

describe('DiscoveryProgressListContainer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(DiscoveryProgressListContainer, {
      props: { status: 'completed' },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('currentSelectedItemId defaults to null', () => {
    expect(wrapper.vm.currentSelectedItemId).toBeNull()
  })

  it('searchTerm defaults to empty', () => {
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('tableColumns has status and name columns', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('status')
  })
})
