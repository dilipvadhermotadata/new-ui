import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getAgentTaskHistoryApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import AgentActionsViewDrawer from '@/modules/asset-management/components/discovery-component/discovery-agent/agent-actions-view-drawer.vue'

describe('AgentActionsViewDrawer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentActionsViewDrawer, {
      props: {
        resource: { id: 1, name: 'action-1', displayName: 'My Action', agentActionType: 'script', totalInstallations: 10 },
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('showDrawer defaults to false', () => {
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('hideDrawer sets showDrawer to false', () => {
    wrapper.vm.showDrawer = true
    wrapper.vm.hideDrawer()
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('triggerAction emits trigger', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })
})
