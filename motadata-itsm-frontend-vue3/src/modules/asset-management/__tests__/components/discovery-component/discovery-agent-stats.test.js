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
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getAgentOverviewKpiApi: vi.fn(() =>
    Promise.resolve({ totalAgents: 100, activeAgents: 80, inactiveAgents: 20, activeUpgrades: 5, inProgressUpgrades: 2, queuedUpgrades: 3, recentlyCreatedAgents: 10 })
  ),
}))
vi.mock('@/components/numeric-slider/progress-viewver.vue', () => ({ default: { name: 'ProgressViewer', template: '<span/>' } }))

import DiscoveryAgentStats from '@/modules/asset-management/components/discovery-component/discovery-agent-stats.vue'

describe('DiscoveryAgentStats', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(DiscoveryAgentStats, {
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('kpi is initialized as object', () => {
    expect(typeof wrapper.vm.kpi).toBe('object')
  })

  it('fleetHealthPercent is a number', () => {
    expect(typeof wrapper.vm.fleetHealthPercent).toBe('number')
  })

  it('fleetHealthPercent calculates correctly after kpi loaded', async () => {
    await wrapper.vm.fetchKpi()
    expect(wrapper.vm.fleetHealthPercent).toBe(80)
  })

  it('fetchKpi calls getAgentOverviewKpiApi and updates kpi', async () => {
    const { getAgentOverviewKpiApi } = await import('@/modules/asset-management/api/discovery-agents-api')
    await wrapper.vm.fetchKpi()
    expect(getAgentOverviewKpiApi).toHaveBeenCalled()
    expect(wrapper.vm.kpi.totalAgents).toBe(100)
  })

  it('fleetHealthPercent is clamped to 0-100', async () => {
    wrapper.vm.kpi = { totalAgents: 0, activeAgents: 0 }
    expect(wrapper.vm.fleetHealthPercent).toBe(0)
  })
})
