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
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ isSaasApplication: { value: false } })),
}))
vi.mock('@/modules/asset-management/components/discovery-component/agent-scan-history/agent-discovery-progress-list-container.vue', () => ({
  default: { name: 'AgentDiscoveryProgressListContainer', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/components/discovery-component/agent-scan-history/agent-running-tab.vue', () => ({
  default: { name: 'AgentRunningTab', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/components/discovery-component/agent-scan-history/agent-pending-tab.vue', () => ({
  default: { name: 'AgentPendingTab', template: '<span/>' },
}))
vi.mock('@/components/data-picker/poller-config-picker.vue', () => ({
  default: { name: 'PollerConfigPicker', template: '<span/>' },
}))

import AgentScanHistory from '@/modules/asset-management/components/discovery-component/agent-scan-history/agent-scan-history.vue'

describe('AgentScanHistory', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentScanHistory, {
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('pollerId defaults to 0', () => {
    expect(wrapper.vm.pollerId).toBe(0)
  })

  it('handleChange sets currentTab to pending when pollerId is set', () => {
    wrapper.vm.pollerId = 5
    wrapper.vm.handleChange()
    expect(wrapper.vm.currentTab).toBe('pending')
  })

  it('handleChange sets currentTab to running when pollerId is 0', () => {
    wrapper.vm.pollerId = 0
    wrapper.vm.handleChange()
    expect(wrapper.vm.currentTab).toBe('running')
  })

  it('currentTab defaults to running on mount when pollerId is 0', () => {
    expect(wrapper.vm.currentTab).toBe('running')
  })
})
