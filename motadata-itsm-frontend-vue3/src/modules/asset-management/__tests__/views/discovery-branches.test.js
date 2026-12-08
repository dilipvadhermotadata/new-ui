import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const { license, route, local } = await vi.hoisted(async () => {
  const { reactive } = await import('vue')
  return {
    license: { modules: ['asset', 'cmdb'] },
    route: reactive({ query: {} }),
    local: (name, props = []) => ({ default: { name, props, template: '<div />' } }),
  }
})

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('vue-router', () => ({ useRoute: () => route }))
vi.mock('@/constants', () => ({ default: { ASSET: 'asset', CMDB: 'cmdb' } }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: ref(license.modules) }),
}))
vi.mock('../../components/discovery-component/network-scan-list.vue', () =>
  local('NetworkScanList')
)
vi.mock('../../components/discovery-component/chrome-os-scan-list.vue', () =>
  local('ChromeOsScanList')
)
vi.mock('../../components/discovery-component/cloud-network-list.vue', () =>
  local('CloudNetworkList', ['type'])
)
vi.mock('../../components/discovery-component/domain-scan-list.vue', () => local('DomainScanList'))
vi.mock('../../components/discovery-component/sccm-scan-list.vue', () => local('SCCMScanList'))
vi.mock('../../components/discovery-component/discovery-service/discovery-service.vue', () =>
  local('DiscoveryService')
)
vi.mock('../../components/discovery-component/dns-configuration.vue', () =>
  local('DnsConfiguration')
)
vi.mock('../../components/discovery-preference-rule/discovery-preference-rule-container.vue', () =>
  local('DiscoveryPreferenceRuleContainer')
)

import Discovery from '../../views/discovery.vue'

const slotStub = (name, props = []) => ({ name, props, template: '<div><slot /></div>' })
const mountView = () =>
  shallowMount(Discovery, {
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

const SCAN_TABS = [
  'discovery_service',
  'network_scan',
  'cloud_network',
  'private_cloud_network',
  'domain_scan',
  'sccm_scan',
  'chromeos_scan',
]

describe('asset-management discovery view', () => {
  beforeEach(() => {
    license.modules = ['asset', 'cmdb']
    route.query = {}
  })

  describe('tab visibility by licensed modules', () => {
    it.each([
      ['asset+cmdb', ['asset', 'cmdb'], true, true, true],
      ['asset only', ['asset'], true, true, false],
      ['cmdb only', ['cmdb'], true, false, false],
      ['neither', [], false, false, false],
    ])('%s', (_, modules, scans, dns, rules) => {
      license.modules = modules
      const t = tabs(mountView())
      SCAN_TABS.forEach((x) => expect(t.includes(x)).toBe(scans))
      expect(t.includes('dns_configuration')).toBe(dns)
      expect(t.includes('discovery_preference_rule')).toBe(rules)
    })
  })

  describe('active tab content', () => {
    it.each([
      ['discovery_service', 'DiscoveryService'],
      ['networkscan', 'NetworkScanList'],
      ['cloudnetwork', 'CloudNetworkList'],
      ['private_cloud_network', 'CloudNetworkList'],
      ['domainscan', 'DomainScanList'],
      ['sccmscan', 'SCCMScanList'],
      ['chromeos', 'ChromeOsScanList'],
      ['dns_configuration', 'DnsConfiguration'],
      ['discovery_preference_rule', 'DiscoveryPreferenceRuleContainer'],
    ])('%s renders %s only', (tab, comp) => {
      route.query = { tab }
      const w = mountView()
      expect(w.findComponent({ name: 'MTab' }).props('activeKey')).toBe(tab)
      const names = [
        'DiscoveryService',
        'NetworkScanList',
        'CloudNetworkList',
        'DomainScanList',
        'SCCMScanList',
        'ChromeOsScanList',
        'DnsConfiguration',
        'DiscoveryPreferenceRuleContainer',
      ]
      names.forEach((n) => expect(w.findComponent({ name: n }).exists()).toBe(n === comp))
    })

    it.each([
      ['cloudnetwork', 'cloud_network'],
      ['private_cloud_network', 'private_cloud_network'],
    ])('%s passes type %s to the cloud list', (tab, type) => {
      route.query = { tab }
      expect(mountView().findComponent({ name: 'CloudNetworkList' }).props('type')).toBe(type)
    })

    it('defaults to discovery_service', () => {
      expect(mountView().findComponent({ name: 'MTab' }).props('activeKey')).toBe(
        'discovery_service'
      )
    })
  })

  describe('tab switching', () => {
    it('MTab update changes the shown content', async () => {
      const w = mountView()
      w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'domainscan')
      await flushPromises()
      expect(w.findComponent({ name: 'DomainScanList' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'DiscoveryService' }).exists()).toBe(false)
    })

    it('follows route query changes but ignores an empty one', async () => {
      const w = mountView()
      route.query = { tab: 'sccmscan' }
      await flushPromises()
      expect(w.findComponent({ name: 'SCCMScanList' }).exists()).toBe(true)
      route.query = {}
      await flushPromises()
      expect(w.findComponent({ name: 'SCCMScanList' }).exists()).toBe(true)
    })
  })
})
