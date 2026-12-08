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

import CancelAgentActions from '@/modules/asset-management/components/discovery-component/discovery-agent/cancel-agent-actions.vue'

describe('CancelAgentActions', () => {
  let wrapper
  const updateApi = vi.fn(() => Promise.resolve({}))

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(CancelAgentActions, {
      props: {
        resource: { id: 1, name: 'action-1', remoteDeployStage: 'ready_to_deploy' },
        moduleName: 'agent_actions',
        updateApi,
        refreshList: vi.fn(),
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('showModal defaults to false', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('processing defaults to false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('triggerAction emits trigger', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleConfirmAction calls updateApi with cancelled stage', async () => {
    await wrapper.vm.handleConfirmAction()
    expect(updateApi).toHaveBeenCalledWith(
      expect.objectContaining({ remoteDeployStage: 'cancelled' })
    )
  })

  it('handleConfirmAction calls refreshList after update', async () => {
    const refreshList = vi.fn()
    const w = shallowMount(CancelAgentActions, {
      props: { resource: { id: 1 }, moduleName: 'agent_actions', updateApi, refreshList },
      global: { plugins: [createPinia()] },
    })
    await w.vm.handleConfirmAction()
    expect(refreshList).toHaveBeenCalled()
  })
})
