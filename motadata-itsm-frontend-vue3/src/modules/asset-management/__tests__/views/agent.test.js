import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: { id: '1' }, query: { moduleName: 'asset' }, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  })),
}))
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: { value: ['asset', 'patch', 'cmdb'] } })),
}))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getAgentSettingApi: vi.fn(() => Promise.resolve({})),
}))

// Stub local components
vi.mock('../../components/discovery-component/agent-network-scan-list.vue', () => ({ default: { template: '<div />', name: 'AgentNetworkScanList' } }))
vi.mock('../../components/discovery-component/agent-scan-history/agent-scan-history.vue', () => ({ default: { template: '<div />', name: 'AgentScanHistory' } }))
vi.mock('../../components/discovery-component/discovery-agents-list.vue', () => ({ default: { template: '<div />', name: 'DiscoveryAgentsList' } }))
vi.mock('../../components/discovery-component/mobile-agents-list.vue', () => ({ default: { template: '<div />', name: 'MobileAgentsList' } }))
vi.mock('../../components/discovery-component/agent-build-list.vue', () => ({ default: { template: '<div />', name: 'AgentBuildList' } }))
vi.mock('../../components/discovery-component/discovery-poller-config.vue', () => ({ default: { template: '<div />', name: 'DiscoveryPollerConfigList' } }))
vi.mock('../../components/discovery-component/credential-profile-list.vue', () => ({ default: { template: '<div />', name: 'CredentialProfileList' } }))
vi.mock('../../organization/components/admin-audit/admin-audit.vue', () => ({ default: { template: '<div />', name: 'AdminAudit' } }))

import Agent from '../../views/agent.vue'

describe('Agent view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(Agent, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has default tab set to agent_installation', () => {
    const wrapper = shallowMount(Agent, {
      global: { plugins: [createPinia()] },
    })
    // currentTab starts as agent_installation
    expect(wrapper.vm.currentTab).toBe('agent_installation')
  })

  it('isOptedAgentServerSecureCommunication defaults to false', () => {
    const wrapper = shallowMount(Agent, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.isOptedAgentServerSecureCommunication).toBe(false)
  })

  it('hasAssetModule returns true when ASSET is in availableModules', () => {
    const wrapper = shallowMount(Agent, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.hasAssetModule).toBe(true)
  })

  it('hasCmdbModule returns true when CMDB is in availableModules', () => {
    const wrapper = shallowMount(Agent, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.hasCmdbModule).toBe(true)
  })
})
