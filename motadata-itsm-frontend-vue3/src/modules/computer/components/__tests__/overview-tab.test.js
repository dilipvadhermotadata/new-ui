/**
 * Test type: Component
 * Covers: components/overview-tab.vue — card gating, count fetches, navigate-tab
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))

vi.mock('@/modules/computer/helpers/options-map', () => ({
  architectureOptions: () => [{ key: 'bit_64', text: '64 BIT' }],
}))

const getEndpointVulnerabilityCountApi = vi.fn()
const getEndpointDeploymentCountApi = vi.fn()
vi.mock('@/modules/computer/computer-api', () => ({
  getEndpointVulnerabilityCountApi: (...args) => getEndpointVulnerabilityCountApi(...args),
  getEndpointDeploymentCountApi: (...args) => getEndpointDeploymentCountApi(...args),
}))

vi.mock('@/modules/remote-deployment/components/analytics-tab/analytics-card.vue', () => ({
  default: {
    name: 'AnalyticsCard',
    template: '<div class="stub-AnalyticsCard"><slot /></div>',
    props: ['icon', 'color', 'title', 'viewMoreTab', 'titleSize', 'headSpacing'],
    emits: ['view-more'],
  },
}))

vi.mock('@components/overview/mini-donut-chart.vue', () => ({
  default: {
    name: 'MiniDonutChart',
    template: '<div class="stub-MiniDonutChart" />',
    props: ['values'],
  },
}))
vi.mock('@components/overview/mini-progress-list.vue', () => ({
  default: {
    name: 'MiniProgressList',
    template: '<div class="stub-MiniProgressList" />',
    props: ['rows'],
  },
}))
vi.mock('@components/overview/mini-bar-chart.vue', () => ({
  default: { name: 'MiniBarChart', template: '<div class="stub-MiniBarChart" />', props: ['bars'] },
}))

import OverviewTab from '../overview-tab.vue'
import AnalyticsCard from '@/modules/remote-deployment/components/analytics-tab/analytics-card.vue'

const defaultProps = {
  resourceId: 1,
  moduleName: 'patch_computers',
  resource: { hostName: 'host1', osName: 'Windows 11' },
  visibleTabIds: ['overview', 'vulnerabilities', 'patches', 'deployment', 'activity'],
}

function mountTab(props = {}) {
  return shallowMountWithPlugins(OverviewTab, { props: { ...defaultProps, ...props } })
}

describe('ComputerOverviewTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getEndpointVulnerabilityCountApi.mockResolvedValue({ approved: 0, declined: 0, total: 0 })
    getEndpointDeploymentCountApi.mockResolvedValue({
      successful: 0,
      failed: 0,
      installing: 0,
      other: 0,
      total: 0,
    })
  })

  it('renders without errors', () => {
    expect(mountTab().exists()).toBe(true)
  })

  describe('card visibility gated by visibleTabIds', () => {
    it('renders a snapshot card for every id present in visibleTabIds', () => {
      const wrapper = mountTab()
      expect(wrapper.findAllComponents(AnalyticsCard).length).toBeGreaterThanOrEqual(3)
    })

    it('hides the vulnerabilities card when it is not in visibleTabIds', () => {
      const wrapper = mountTab({ visibleTabIds: ['overview', 'patches', 'deployment'] })
      const titles = wrapper.findAllComponents(AnalyticsCard).map((c) => c.props('viewMoreTab'))
      expect(titles).not.toContain('vulnerabilities')
    })

    it('hides the patches card when it is not in visibleTabIds', () => {
      const wrapper = mountTab({ visibleTabIds: ['overview', 'vulnerabilities', 'deployment'] })
      const titles = wrapper.findAllComponents(AnalyticsCard).map((c) => c.props('viewMoreTab'))
      expect(titles).not.toContain('patches')
    })

    it('hides the deployment card when it is not in visibleTabIds', () => {
      const wrapper = mountTab({ visibleTabIds: ['overview', 'vulnerabilities', 'patches'] })
      const titles = wrapper.findAllComponents(AnalyticsCard).map((c) => c.props('viewMoreTab'))
      expect(titles).not.toContain('deployment')
    })

    it('renders none of the three snapshot cards when none are visible', () => {
      const wrapper = mountTab({ visibleTabIds: ['overview'] })
      // The system-information card always renders with no viewMoreTab — filter it out.
      const titles = wrapper
        .findAllComponents(AnalyticsCard)
        .map((c) => c.props('viewMoreTab'))
        .filter(Boolean)
      expect(titles).toEqual([])
    })
  })

  describe('navigate-tab emits', () => {
    it('emits navigate-tab with the card id when its view-more fires', async () => {
      const wrapper = mountTab()
      const patchCard = wrapper
        .findAllComponents(AnalyticsCard)
        .find((c) => c.props('viewMoreTab') === 'patches')
      await patchCard.vm.$emit('view-more')
      expect(wrapper.emitted('navigate-tab')[0]).toEqual(['patches'])
    })
  })

  describe('count-fetching APIs on mount', () => {
    it('fetches approved/declined vulnerability counts when the tab is visible', async () => {
      getEndpointVulnerabilityCountApi.mockResolvedValueOnce({ approved: 5, declined: 2, total: 7 })
      const wrapper = mountTab()
      await flushPromises()
      expect(getEndpointVulnerabilityCountApi).toHaveBeenCalledWith(1)
      const donut = wrapper.findComponent({ name: 'MiniDonutChart' })
      expect(donut.props('values').map((v) => v.value)).toEqual([5, 2])
      expect(wrapper.text()).toContain('7')
    })

    it('skips the vulnerability count fetch when the tab is not visible', async () => {
      mountTab({ visibleTabIds: ['overview', 'patches', 'deployment'] })
      await flushPromises()
      expect(getEndpointVulnerabilityCountApi).not.toHaveBeenCalled()
    })

    it('reads missing/installed/ignored/total patch counts off the endpoint record', () => {
      const wrapper = mountTab({
        resource: { missingPatch: 3, installedPatch: 8, declinedPatch: 1, totalPatch: 12 },
      })
      const rows = wrapper.findComponent({ name: 'MiniProgressList' }).props('rows')
      expect(rows.map((r) => r.count)).toEqual([3, 8, 1])
      expect(wrapper.text()).toContain('12')
    })

    it('maps the endpoint deployment counts onto the status bars', async () => {
      getEndpointDeploymentCountApi.mockResolvedValueOnce({
        successful: 2,
        failed: 1,
        installing: 3,
        other: 4,
        total: 10,
      })
      const wrapper = mountTab()
      await flushPromises()
      expect(getEndpointDeploymentCountApi).toHaveBeenCalledWith(1)
      const bars = wrapper.findComponent({ name: 'MiniBarChart' }).props('bars')
      expect(bars.map((b) => [b.key, b.count])).toEqual([
        ['success', 2],
        ['failed', 1],
        ['inProgress', 3],
        ['other', 4],
      ])
    })

    it('falls back to zero counts when the analytics calls fail', async () => {
      getEndpointVulnerabilityCountApi.mockRejectedValueOnce(new Error('x'))
      getEndpointDeploymentCountApi.mockRejectedValueOnce(new Error('x'))
      const wrapper = mountTab()
      await flushPromises()
      const bars = wrapper.findComponent({ name: 'MiniBarChart' }).props('bars')
      expect(bars.every((b) => b.count === 0)).toBe(true)
    })

    it('skips the deployment count fetch when the tab is not visible', async () => {
      mountTab({ visibleTabIds: ['overview', 'vulnerabilities', 'patches'] })
      await flushPromises()
      expect(getEndpointDeploymentCountApi).not.toHaveBeenCalled()
    })
  })

  describe('system information fields', () => {
    it('falls back to --- for unset resource fields', () => {
      const wrapper = mountTab({ resource: {} })
      expect(wrapper.text()).toContain('---')
    })

    it('maps a known architecture key to its readable label', () => {
      const wrapper = mountTab({ resource: { architecture: 'bit_64' } })
      expect(wrapper.text()).toContain('64 BIT')
    })
  })
})
