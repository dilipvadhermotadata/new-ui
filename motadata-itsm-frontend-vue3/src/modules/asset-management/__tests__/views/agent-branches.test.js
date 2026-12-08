import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const { license, route, getAgentSettingApi, local } = await vi.hoisted(async () => {
  const { reactive } = await import('vue')
  return {
    license: { modules: ['asset'] },
    route: reactive({ query: {} }),
    getAgentSettingApi: (await import('vitest')).vi.fn(),
    local: (name, props = []) => ({ default: { name, props, template: '<div />' } }),
  }
})

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('vue-router', () => ({ useRoute: () => route }))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', PATCH: 'patch', VULN: 'vuln', AGENT: 'agent' },
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: ref(license.modules) }),
}))
vi.mock('../../api/discovery-agents-api', () => ({
  getAgentSettingApi,
}))

vi.mock('../../components/discovery-component/agent-network-scan-list.vue', () =>
  local('AgentNetworkScanList', ['isOptedAgentServerSecureCommunication'])
)
vi.mock('../../components/discovery-component/agent-scan-history/agent-scan-history.vue', () =>
  local('AgentScanHistory')
)
vi.mock('../../components/discovery-component/discovery-agents-list.vue', () =>
  local('DiscoveryAgentsList')
)
vi.mock('../../components/discovery-component/mobile-agents-list.vue', () =>
  local('MobileAgentsList')
)
vi.mock('../../components/discovery-component/agent-build-list.vue', () =>
  local('AgentBuildList', ['isOptedAgentServerSecureCommunication'])
)
vi.mock('../../components/discovery-component/discovery-poller-config.vue', () =>
  local('DiscoveryPollerConfigList', ['isOptedAgentServerSecureCommunication'])
)
vi.mock('../../components/discovery-component/credential-profile-list.vue', () =>
  local('CredentialProfileList', ['isOptedAgentServerSecureCommunication', 'credentialType'])
)
vi.mock('../../../organization/components/admin-audit/admin-audit.vue', () =>
  local('AdminAudit', ['moduleName'])
)

import Agent from '../../views/agent.vue'

const slotStub = (name, props = []) => ({
  name,
  props,
  template: '<div><slot /></div>',
})
const mountAgent = () =>
  shallowMount(Agent, {
    global: {
      stubs: {
        AdminPage: slotStub('AdminPage'),
        FlotoFixedView: slotStub('FlotoFixedView'),
        FlotoScrollView: slotStub('FlotoScrollView'),
        MTab: slotStub('MTab', ['activeKey']),
        MTabPane: slotStub('MTabPane', ['tab']),
      },
    },
  })
const tabs = (w) => w.findAllComponents({ name: 'MTabPane' }).map((p) => p.props('tab'))

describe('asset-management agent view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    license.modules = ['asset']
    route.query = {}
    getAgentSettingApi.mockResolvedValue({})
  })

  describe('tab visibility by licensed modules', () => {
    const agentTabs = ['agent_installation', 'agent_build', 'agent_installation_history', 'agent']
    const always = ['discovery_poller', 'agent_credential_profile', 'agent_audit']
    it.each([
      ['asset', ['asset'], true, true],
      ['cmdb', ['cmdb'], true, true],
      ['patch', ['patch'], true, false],
      ['vuln', ['vuln'], true, false],
      ['none', [], false, false],
    ])('%s license', (_, modules, showAgentTabs, showMobile) => {
      license.modules = modules
      const t = tabs(mountAgent())
      agentTabs.forEach((x) => expect(t.includes(x)).toBe(showAgentTabs))
      expect(t.includes('mobile_agent')).toBe(showMobile)
      always.forEach((x) => expect(t).toContain(x))
    })
  })

  describe('initial tab', () => {
    it.each([
      ['asset licensed', ['asset'], {}, 'agent_installation'],
      ['cmdb licensed', ['cmdb'], {}, 'agent_installation'],
      ['patch licensed', ['patch'], {}, 'agent_installation'],
      ['only vuln licensed', ['vuln'], {}, 'discovery_poller'],
      ['no license', [], {}, 'discovery_poller'],
      ['query tab wins', ['asset'], { tab: 'agents' }, 'agents'],
    ])('%s', (_, modules, query, expected) => {
      license.modules = modules
      route.query = query
      expect(mountAgent().findComponent({ name: 'MTab' }).props('activeKey')).toBe(expected)
    })
  })

  describe('active tab content', () => {
    it.each([
      ['agent_installation', 'AgentNetworkScanList'],
      ['agent_build', 'AgentBuildList'],
      ['agent_installation_history', 'AgentScanHistory'],
      ['agents', 'DiscoveryAgentsList'],
      ['mobile_agents', 'MobileAgentsList'],
      ['discovery_poller', 'DiscoveryPollerConfigList'],
      ['agent_credential_profile', 'CredentialProfileList'],
      ['agent_audit', 'AdminAudit'],
    ])('%s renders only %s', (tab, comp) => {
      route.query = { tab }
      const w = mountAgent()
      const names = [
        'AgentNetworkScanList',
        'AgentBuildList',
        'AgentScanHistory',
        'DiscoveryAgentsList',
        'MobileAgentsList',
        'DiscoveryPollerConfigList',
        'CredentialProfileList',
        'AdminAudit',
      ]
      names.forEach((n) => expect(w.findComponent({ name: n }).exists()).toBe(n === comp))
    })

    it('audit tab scopes to the agent module', () => {
      route.query = { tab: 'agent_audit' }
      expect(mountAgent().findComponent({ name: 'AdminAudit' }).props('moduleName')).toBe('agent')
    })

    it('credential tab uses the agent credential type', () => {
      route.query = { tab: 'agent_credential_profile' }
      expect(
        mountAgent().findComponent({ name: 'CredentialProfileList' }).props('credentialType')
      ).toBe('agent')
    })
  })

  describe('secure communication preference', () => {
    it.each([
      [{ optForMoreSecureCommunication: true }, true],
      [{ optForMoreSecureCommunication: false }, false],
      [{}, false],
    ])('preference %j -> %s passed to children', async (pref, expected) => {
      route.query = { tab: 'agent_build' }
      getAgentSettingApi.mockResolvedValue(pref)
      const w = mountAgent()
      await flushPromises()
      expect(getAgentSettingApi).toHaveBeenCalledTimes(1)
      expect(
        w.findComponent({ name: 'AgentBuildList' }).props('isOptedAgentServerSecureCommunication')
      ).toBe(expected)
    })

    it('credential list refresh re-fetches the preference', async () => {
      route.query = { tab: 'agent_credential_profile' }
      getAgentSettingApi.mockResolvedValue({})
      const w = mountAgent()
      await flushPromises()
      getAgentSettingApi.mockResolvedValue({ optForMoreSecureCommunication: true })
      w.findComponent({ name: 'CredentialProfileList' }).vm.$emit('refresh-preference')
      await flushPromises()
      expect(getAgentSettingApi).toHaveBeenCalledTimes(2)
      expect(
        w
          .findComponent({ name: 'CredentialProfileList' })
          .props('isOptedAgentServerSecureCommunication')
      ).toBe(true)
    })
  })

  describe('tab switching', () => {
    it('MTab update switches content', async () => {
      const w = mountAgent()
      w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'agents')
      await flushPromises()
      expect(w.findComponent({ name: 'DiscoveryAgentsList' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'AgentNetworkScanList' }).exists()).toBe(false)
    })

    it('route query change switches tab, empty query is ignored', async () => {
      const w = mountAgent()
      route.query = { tab: 'agent_audit' }
      await flushPromises()
      expect(w.findComponent({ name: 'AdminAudit' }).exists()).toBe(true)
      route.query = {}
      await flushPromises()
      expect(w.findComponent({ name: 'AdminAudit' }).exists()).toBe(true)
    })
  })
})
