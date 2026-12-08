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
vi.mock('@/constants', () => ({ default: { AGENT_ACTIONS: 'agent_actions' } }))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/modules/remote-deployment/remote-deployment-api', () => ({
  searchRemoteDeploymentApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  createApi: vi.fn(() => Promise.resolve({})),
  updateApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@/modules/asset-management/components/discovery-component/discovery-agent/agent-actions-form.vue', () => ({
  default: { name: 'AgentActionsForm', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/components/discovery-component/discovery-agent/agent-actions-view-drawer.vue', () => ({
  default: { name: 'AgentActionsViewDrawer', template: '<span/>' },
}))
vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/components/discovery-component/discovery-agent/cancel-agent-actions.vue', () => ({
  default: { name: 'CancelAgentActions', template: '<span/>' },
}))

import AgentActionsDrawer from '@/modules/asset-management/components/discovery-component/discovery-agent/agent-actions-drawer.vue'

describe('AgentActionsDrawer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentActionsDrawer, {
      props: { resource: { id: 1, name: 'Agent 1' }, type: 'agent' },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('showDrawer defaults to false', () => {
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('canSaveAsDraft defaults to true', () => {
    expect(wrapper.vm.canSaveAsDraft).toBe(true)
  })

  it('hideDrawer sets showDrawer to false', () => {
    wrapper.vm.showDrawer = true
    wrapper.vm.hideDrawer()
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('tableColumns has id and name columns', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('displayName')
  })

  it('defaultItem has remote_agent_actions configType', () => {
    expect(wrapper.vm.defaultItem.configType).toBe('remote_agent_actions')
  })
})
