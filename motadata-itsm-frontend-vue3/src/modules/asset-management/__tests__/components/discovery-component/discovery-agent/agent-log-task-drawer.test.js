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
vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/components/discovery-component/discovery-agent/agent-log-request-drawer.vue', () => ({
  default: { name: 'AgentLogRequestDrawer', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/components/discovery-component/discovery-agent/agent-task-history-drawer.vue', () => ({
  default: { name: 'AgentTaskHistoryDrawer', template: '<span/>' },
}))

import AgentLogTaskDrawer from '@/modules/asset-management/components/discovery-component/discovery-agent/agent-log-task-drawer.vue'

describe('AgentLogTaskDrawer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentLogTaskDrawer, {
      props: {
        resource: { id: 1, name: 'agent-1', hostName: '192.168.1.1', ipAddress: '192.168.1.1' },
        type: 'agent',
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
