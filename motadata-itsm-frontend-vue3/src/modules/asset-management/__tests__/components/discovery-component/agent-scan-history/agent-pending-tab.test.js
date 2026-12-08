import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@ui', () => ({ errorToast: vi.fn(), successToast: vi.fn() }))
vi.mock('@/modules/asset-management/api/agent-discovery-progress-api.js', () => ({
  getAgentDiscoveryProgressApi: vi.fn(() => Promise.resolve({ items: [{ id: 1, networkName: 'Test' }], total: 1 })),
  scanHistoryStopAgentNetworkScanApi: vi.fn(() => Promise.resolve(true)),
}))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/modules/asset-management/components/discovery-component/agent-scan-history/agent-progress-history.vue', () => ({
  default: { name: 'AgentProgressHistory', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/components/discovery-component/discovery-service/stop-discovery-service-btn.vue', () => ({
  default: { name: 'StopDiscoveryServiceBtn', template: '<span/>' },
}))

import AgentPendingTab from '@/modules/asset-management/components/discovery-component/agent-scan-history/agent-pending-tab.vue'

describe('AgentPendingTab', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentPendingTab, {
      props: { parentId: 0 },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('details is initialized as object', () => {
    expect(typeof wrapper.vm.details).toBe('object')
  })

  it('refreshCount starts at 1', () => {
    expect(wrapper.vm.refreshCount).toBe(1)
  })

  it('handleRefresh increments refreshCount', async () => {
    await wrapper.vm.handleRefresh()
    expect(wrapper.vm.refreshCount).toBe(2)
  })

  it('getDiscoveryProgress calls api with pending status', async () => {
    const { getAgentDiscoveryProgressApi } = await import('@/modules/asset-management/api/agent-discovery-progress-api.js')
    await wrapper.vm.getDiscoveryProgress()
    expect(getAgentDiscoveryProgressApi).toHaveBeenCalledWith(
      expect.objectContaining({ statuses: ['pending'] }),
      undefined, undefined
    )
  })
})
