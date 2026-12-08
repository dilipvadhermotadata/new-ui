import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import AgentActionsForm from '@/modules/asset-management/components/discovery-component/discovery-agent/agent-actions-form.vue'

describe('AgentActionsForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentActionsForm, {
      props: {
        formData: { displayName: '', description: '', agentActionType: 'script' },
        resetForm: vi.fn(),
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    expect(wrapper.props('formData').agentActionType).toBe('script')
  })

  it('agentActionTypeOptions has entries', () => {
    expect(wrapper.vm.agentActionTypeOptions.length).toBeGreaterThan(0)
  })

  it('resetForm prop is a function', () => {
    expect(typeof wrapper.props('resetForm')).toBe('function')
  })
})
