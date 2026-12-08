import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@constants', () => ({
  default: { INTEGRATION_CONNECTOR: 'integration_connector' },
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ tc: (k) => k })),
}))
vi.mock(
  '@modules/asset-management/components/discovery-component/discovery-agents-list.vue',
  () => ({
    default: {
      name: 'DiscoveryAgentsList',
      template: '<div />',
      props: ['type', 'fetchFn', 'deleteFn', 'restoreFn', 'hiddenColumns'],
    },
  })
)
vi.mock(
  '@modules/asset-management/components/discovery-component/credential-profile-list.vue',
  () => ({
    default: { name: 'CredentialProfileList', template: '<div />', props: ['credentialType'] },
  })
)
vi.mock('@modules/organization/components/admin-audit/admin-audit.vue', () => ({
  default: {
    name: 'AdminAudit',
    template: '<div />',
    props: { moduleName: {}, hideTitle: { type: Boolean } },
  },
}))
vi.mock('../../../integration-connector-api', () => ({
  getIntegrationConnectorsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteIntegrationConnectorApi: vi.fn().mockResolvedValue({}),
  restoreIntegrationConnectorApi: vi.fn().mockResolvedValue({}),
}))

import IntegrationConnectorContainer from '../integration-connector-container.vue'
import {
  getIntegrationConnectorsApi,
  deleteIntegrationConnectorApi,
  restoreIntegrationConnectorApi,
} from '../../../integration-connector-api'

describe('IntegrationConnectorContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function createWrapper() {
    return shallowMount(IntegrationConnectorContainer)
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('starts on integration_connector_list tab', () => {
    expect(createWrapper().vm.$.setupState.currentTab).toBe('integration_connector_list')
  })

  it('shows DiscoveryAgentsList on default tab', () => {
    expect(createWrapper().html()).toContain('discovery-agents-list-stub')
  })

  it('does not show CredentialProfileList on default tab', () => {
    expect(createWrapper().html()).not.toContain('credential-profile-list-stub')
  })

  it('shows CredentialProfileList when tab is integration_connector_credential_profile', async () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.currentTab = 'integration_connector_credential_profile'
    await wrapper.vm.$nextTick()
    expect(wrapper.html()).toContain('credential-profile-list-stub')
    expect(wrapper.html()).not.toContain('discovery-agents-list-stub')
  })

  it('shows AdminAudit when tab is integration_connector_audit', async () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.currentTab = 'integration_connector_audit'
    await wrapper.vm.$nextTick()
    expect(wrapper.html()).toContain('admin-audit-stub')
    expect(wrapper.html()).not.toContain('discovery-agents-list-stub')
  })

  // The page header already shows the audit title, so AdminAudit must hide its own
  // in-component title/divider to avoid a duplicate header.
  it('passes hide-title to AdminAudit', async () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.currentTab = 'integration_connector_audit'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'AdminAudit' }).props('hideTitle')).toBe(true)
  })

  it('getIntegrationConnectors calls getIntegrationConnectorsApi', async () => {
    const wrapper = createWrapper()
    const criteria = [{ field: 'name', value: 'test' }]
    await wrapper.vm.$.setupState.getIntegrationConnectors(criteria, {}, 10, 0)
    expect(getIntegrationConnectorsApi).toHaveBeenCalledWith(criteria, {}, 10, 0)
  })

  it('deleteIntegrationConnector calls deleteIntegrationConnectorApi', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.deleteIntegrationConnector([1, 2])
    expect(deleteIntegrationConnectorApi).toHaveBeenCalledWith([1, 2])
  })

  it('restoreintegrationConnector calls restoreIntegrationConnectorApi', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.restoreintegrationConnector([3])
    expect(restoreIntegrationConnectorApi).toHaveBeenCalledWith([3])
  })
  describe('v-model bindings', () => {
    it('MTab: update:activeKey writes currentTab and swaps the rendered panel', async () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.$.setupState.currentTab).toBe('integration_connector_list')
      await wrapper
        .findComponent({ name: 'MTab' })
        .vm.$emit('update:activeKey', 'integration_connector_credential_profile')
      expect(wrapper.vm.$.setupState.currentTab).toBe('integration_connector_credential_profile')
      await wrapper.vm.$nextTick()
      expect(wrapper.html()).toContain('credential-profile-list-stub')
      expect(wrapper.html()).not.toContain('discovery-agents-list-stub')
    })
  })
})
