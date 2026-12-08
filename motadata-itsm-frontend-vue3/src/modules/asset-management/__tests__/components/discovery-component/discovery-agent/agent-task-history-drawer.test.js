import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/constants', () => ({ default: { AGENT_TASK_HISTORY: 'agent_task_history' } }))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  searchAgentTaskHistoryApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import AgentTaskHistoryDrawer from '@/modules/asset-management/components/discovery-component/discovery-agent/agent-task-history-drawer.vue'

describe('AgentTaskHistoryDrawer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentTaskHistoryDrawer, {
      props: { resource: { id: 1, name: 'agent-1' } },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has name and status columns', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('executionStatus')
  })

  it('searchCriterias defaults to empty quals', () => {
    expect(wrapper.vm.searchCriterias.quals).toEqual([])
  })

  it('applyCriteria updates searchCriterias', () => {
    wrapper.vm.applyCriteria({ quals: [{ id: 1 }] }, vi.fn())
    expect(wrapper.vm.searchCriterias.quals).toHaveLength(1)
  })
})
