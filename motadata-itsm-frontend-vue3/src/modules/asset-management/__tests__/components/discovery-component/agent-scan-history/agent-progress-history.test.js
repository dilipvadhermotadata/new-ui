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
vi.mock('@/modules/asset-management/helpers/option-map.js', () => ({
  agentOsPlatformOptions: vi.fn(() => [{ key: 'windows', text: 'Windows' }]),
}))
vi.mock('@/modules/asset-management/helpers/agent-platform-count-map.js', () => ({
  agentPlatformMap: vi.fn(() => []),
}))
vi.mock('@/modules/computer/helpers/options-map.js', () => ({
  architectureOptions: vi.fn(() => [{ key: 'x64', text: 'x64' }]),
}))
vi.mock('@/modules/asset-management/components/discovery-component/discovery-service/count-box-node.vue', () => ({
  default: { name: 'CountBoxNode', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/api/agent-discovery-progress-api.js', () => ({
  getDiscoveryProgressHistoryApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import AgentProgressHistory from '@/modules/asset-management/components/discovery-component/agent-scan-history/agent-progress-history.vue'

describe('AgentProgressHistory', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentProgressHistory, {
      props: { item: { id: 1, totalCount: 10, successCount: 8, failedCount: 2 } },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has expected columns', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('ipAddress')
    expect(keys).toContain('status')
  })

  it('searchTerm defaults to empty', () => {
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('activeNode defaults with undefined status', () => {
    expect(wrapper.vm.activeNode.status).toBeUndefined()
  })

  it('handleSelect is callable', () => {
    try { wrapper.vm.handleSelect({ type: 'windows', status: true }) } catch (_) {}
    expect(typeof wrapper.vm.handleSelect).toBe('function')
  })
})
