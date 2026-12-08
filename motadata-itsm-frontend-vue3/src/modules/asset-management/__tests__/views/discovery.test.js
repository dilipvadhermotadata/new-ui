import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: { value: ['asset', 'cmdb'] } })),
}))
vi.mock('@/constants', () => ({ default: { ASSET: 'asset', CMDB: 'cmdb' } }))
vi.mock('../../components/discovery-component/network-scan-list.vue', () => ({ default: { template: '<div />', name: 'NetworkScanList' } }))
vi.mock('../../components/discovery-component/chrome-os-scan-list.vue', () => ({ default: { template: '<div />', name: 'ChromeOsScanList' } }))
vi.mock('../../components/discovery-component/cloud-network-list.vue', () => ({ default: { template: '<div />', name: 'CloudNetworkList' } }))
vi.mock('../../components/discovery-component/domain-scan-list.vue', () => ({ default: { template: '<div />', name: 'DomainScanList' } }))
vi.mock('../../components/discovery-component/sccm-scan-list.vue', () => ({ default: { template: '<div />', name: 'SCCMScanList' } }))
vi.mock('../../components/discovery-component/discovery-service/discovery-service.vue', () => ({ default: { template: '<div />', name: 'DiscoveryService' } }))
vi.mock('../../components/discovery-component/dns-configuration.vue', () => ({ default: { template: '<div />', name: 'DnsConfiguration' } }))
vi.mock('../../components/discovery-preference-rule/discovery-preference-rule-container.vue', () => ({ default: { template: '<div />', name: 'DiscoveryPreferenceRuleContainer' } }))

import Discovery from '../../views/discovery.vue'

describe('Discovery view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(Discovery, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('default tab is discovery_service', () => {
    const wrapper = shallowMount(Discovery, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.currentTab).toBe('discovery_service')
  })

  it('hasAssetModule returns true', () => {
    const wrapper = shallowMount(Discovery, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.hasAssetModule).toBe(true)
  })

  it('hasCmdbModule returns true', () => {
    const wrapper = shallowMount(Discovery, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.hasCmdbModule).toBe(true)
  })

  it('currentTab setter updates value', () => {
    const wrapper = shallowMount(Discovery, {
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.currentTab = 'networkscan'
    expect(wrapper.vm.currentTab).toBe('networkscan')
  })
})
