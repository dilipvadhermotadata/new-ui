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
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getAgentLogRequestApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  getAgentsLogApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  requestLogApi: vi.fn(() => Promise.resolve({})),
  requestAgentLogApi: vi.fn(() => Promise.resolve({})),
}))

import AgentLogRequestDrawer from '@/modules/asset-management/components/discovery-component/discovery-agent/agent-log-request-drawer.vue'

describe('AgentLogRequestDrawer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentLogRequestDrawer, {
      props: {
        resource: { id: 1, name: 'agent-1' },
        type: 'agent',
      },
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div><slot /></div>',
            methods: { refresh: vi.fn() },
          },
        },
      },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has required columns', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('state')
  })

  it('requestForLog calls requestLogApi', async () => {
    const { requestLogApi } = await import('@/modules/asset-management/api/discovery-agents-api')
    try { await wrapper.vm.requestForLog(1, 'agent') } catch (_) {}
    expect(requestLogApi).toHaveBeenCalledWith(1, 'agent')
  })
})
