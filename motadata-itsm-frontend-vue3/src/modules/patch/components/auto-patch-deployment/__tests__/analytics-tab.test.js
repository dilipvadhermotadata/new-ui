import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const { getAutoPatchDeploymentAnalyticsApi, getRemoteOfficesApi } = vi.hoisted(() => ({
  getAutoPatchDeploymentAnalyticsApi: vi.fn(),
  getRemoteOfficesApi: vi.fn(),
}))

vi.mock('@/modules/patch/patch-api', () => ({ getAutoPatchDeploymentAnalyticsApi }))
vi.mock('@/modules/patch-management/api/remote-office-api', () => ({ getRemoteOfficesApi }))
vi.mock('../overall-deployment-status.vue', () => ({
  default: { name: 'OverallDeploymentStatus', props: ['data'], template: '<div />' },
}))
vi.mock('../patches-by-severity.vue', () => ({
  default: { name: 'PatchesBySeverity', props: ['data'], template: '<div />' },
}))
vi.mock('../patch-status-by-remote-office.vue', () => ({
  default: { name: 'PatchStatusByRemoteOffice', props: ['data'], template: '<div />' },
}))

import AnalyticsTab from '../analytics-tab.vue'

const PickerStub = {
  name: 'FlotoDropdownPicker',
  props: ['modelValue', 'options', 'allowClear'],
  emits: ['update:modelValue'],
  template: '<div class="stub-picker" />',
}
const LoaderStub = {
  name: 'FlotoContentLoader',
  props: ['loading', 'skeleton'],
  template: '<div class="stub-loader"><slot /></div>',
}

const factory = (patchDeployment = { id: 7 }) =>
  shallowMount(AnalyticsTab, {
    props: { patchDeployment },
    global: { stubs: { FlotoDropdownPicker: PickerStub, FlotoContentLoader: LoaderStub } },
  })

const statusChart = (w) => w.findComponent({ name: 'OverallDeploymentStatus' })
const severityChart = (w) => w.findComponent({ name: 'PatchesBySeverity' })
const officeChart = (w) => w.findComponent({ name: 'PatchStatusByRemoteOffice' })
const metricValues = (w) => w.findAll('.text-xl').map((el) => el.text())

describe('AutoPatchDeploymentAnalyticsTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getAutoPatchDeploymentAnalyticsApi.mockResolvedValue({})
    getRemoteOfficesApi.mockResolvedValue({ items: [] })
  })

  describe('rendering', () => {
    it('mounts without error', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.exists()).toBe(true)
    })

    it('is named AutoPatchDeploymentAnalyticsTab', () => {
      expect(AnalyticsTab.name).toBe('AutoPatchDeploymentAnalyticsTab')
    })

    it('renders the three charts', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(statusChart(wrapper).exists()).toBe(true)
      expect(severityChart(wrapper).exists()).toBe(true)
      expect(officeChart(wrapper).exists()).toBe(true)
    })

    it('renders six summary metric cards', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(metricValues(wrapper)).toHaveLength(6)
    })

    it('offers the six time filter options with the chart skeleton', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(
        wrapper
          .findComponent(PickerStub)
          .props('options')
          .map((o) => o.key)
      ).toEqual(['today', 'last_7_days', 'last_15_days', 'last_30_days', 'this_week', 'this_month'])
      expect(wrapper.findComponent(LoaderStub).props('skeleton')).toBe('chart')
    })

    it('does not allow the time filter to be cleared', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.findComponent(PickerStub).props('allowClear')).toBe(false)
    })
  })

  describe('fetching', () => {
    it('requests analytics for the deployment on mount, defaulting to last 7 days', async () => {
      factory({ id: 42 })
      await flushPromises()
      expect(getAutoPatchDeploymentAnalyticsApi).toHaveBeenCalledWith(42, 'LAST_7_DAYS')
    })

    it('does not fetch when the deployment has no id', async () => {
      factory({})
      await flushPromises()
      expect(getAutoPatchDeploymentAnalyticsApi).not.toHaveBeenCalled()
    })

    it.each([
      ['today', 'TODAY'],
      ['last_15_days', 'LAST_15_DAYS'],
      ['last_30_days', 'LAST_30_DAYS'],
      ['this_week', 'THIS_WEEK'],
      ['this_month', 'THIS_MONTH'],
    ])('maps the %s filter to %s', async (key, apiValue) => {
      const wrapper = factory()
      await flushPromises()
      wrapper.findComponent(PickerStub).vm.$emit('update:modelValue', key)
      await flushPromises()
      expect(getAutoPatchDeploymentAnalyticsApi).toHaveBeenLastCalledWith(7, apiValue)
    })

    it('falls back to last 7 days for an unrecognised filter', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.findComponent(PickerStub).vm.$emit('update:modelValue', 'nonsense')
      await flushPromises()
      expect(getAutoPatchDeploymentAnalyticsApi).toHaveBeenLastCalledWith(7, 'LAST_7_DAYS')
    })

    it('clears the loading flag once the request settles', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.findComponent(LoaderStub).props('loading')).toBe(false)
    })

    it('clears the loading flag even when the request rejects', async () => {
      const swallow = () => {}
      process.on('unhandledRejection', swallow)
      try {
        getAutoPatchDeploymentAnalyticsApi.mockRejectedValue(new Error('boom'))
        const wrapper = factory()
        await flushPromises()
        expect(wrapper.findComponent(LoaderStub).props('loading')).toBe(false)
      } finally {
        process.off('unhandledRejection', swallow)
      }
    })
  })

  describe('summary metrics', () => {
    it('shows zeroes when the response is empty', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(metricValues(wrapper)).toEqual(['0.00%', '0', '0', '0', '0', '0'])
    })

    it('formats the success rate as a two-decimal percentage', async () => {
      getAutoPatchDeploymentAnalyticsApi.mockResolvedValue({ patchSuccessRate: 91.5 })
      const wrapper = factory()
      await flushPromises()
      expect(metricValues(wrapper)[0]).toBe('91.50%')
    })

    it('formats counts with thousands separators', async () => {
      getAutoPatchDeploymentAnalyticsApi.mockResolvedValue({ patchesDeployed: 12345 })
      const wrapper = factory()
      await flushPromises()
      expect(metricValues(wrapper)[1]).toBe('12,345')
    })

    it('renders each count in its own metric slot', async () => {
      getAutoPatchDeploymentAnalyticsApi.mockResolvedValue({
        patchSuccessRate: 50,
        patchesDeployed: 1,
        devicesPatched: 2,
        pendingPatches: 3,
        failedDeployments: 4,
        expiredDeployments: 5,
      })
      const wrapper = factory()
      await flushPromises()
      expect(metricValues(wrapper)).toEqual(['50.00%', '1', '2', '3', '4', '5'])
    })
  })

  describe('deployment status chart', () => {
    it('always plots all seven statuses, even at zero', async () => {
      const wrapper = factory()
      await flushPromises()
      const data = statusChart(wrapper).props('data')
      expect(data).toHaveLength(7)
      data.forEach((slice) => {
        expect(slice.y).toBe(0)
        expect(slice.color).toMatch(/^var\(--/)
      })
    })

    it('reads each status off the global summary', async () => {
      getAutoPatchDeploymentAnalyticsApi.mockResolvedValue({
        globalSummary: {
          draft: 1,
          readyToDeploy: 2,
          inProgress: 3,
          completed: 4,
          expired: 5,
          cancelled: 6,
          partialCompleted: 7,
        },
      })
      const wrapper = factory()
      await flushPromises()
      expect(
        statusChart(wrapper)
          .props('data')
          .map((s) => s.y)
      ).toEqual([1, 2, 3, 4, 5, 6, 7])
    })
  })

  describe('severity chart', () => {
    it('always plots the five severities in a fixed order', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(
        severityChart(wrapper)
          .props('data')
          .map((s) => s.name)
      ).toEqual(['Critical', 'Important', 'Moderate', 'Low', 'Unspecified'])
    })

    it('reads the counts off severityWiseCount', async () => {
      getAutoPatchDeploymentAnalyticsApi.mockResolvedValue({
        severityWiseCount: { critical: 9, low: 2 },
      })
      const wrapper = factory()
      await flushPromises()
      expect(
        severityChart(wrapper)
          .props('data')
          .map((s) => s.y)
      ).toEqual([9, 0, 0, 2, 0])
    })

    it('gives each severity its own colour', async () => {
      const wrapper = factory()
      await flushPromises()
      const colors = severityChart(wrapper)
        .props('data')
        .map((s) => s.color)
      expect(new Set(colors).size).toBe(5)
    })
  })

  describe('remote office chart', () => {
    it('plots nothing when there is no remote office summary', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(officeChart(wrapper).props('data')).toEqual([])
    })

    it('maps each office to the execution status points', async () => {
      getAutoPatchDeploymentAnalyticsApi.mockResolvedValue({
        remoteOfficeSummary: {
          3: { statusdata: { successful: 5, failed: 2, installing: 1, other: 4 } },
        },
      })
      const wrapper = factory()
      await flushPromises()
      const [office] = officeChart(wrapper).props('data')
      expect(office.name).toBe('office_with_id')
      expect(office.points.map((point) => point.key)).toEqual([
        'successful',
        'failed',
        'installing',
        'other',
      ])
      expect(office.points.map((point) => point.y)).toEqual([5, 2, 1, 4])
    })

    it('defaults every execution status to zero when statusdata is missing', async () => {
      getAutoPatchDeploymentAnalyticsApi.mockResolvedValue({
        remoteOfficeSummary: { 3: {} },
      })
      const wrapper = factory()
      await flushPromises()
      const [office] = officeChart(wrapper).props('data')
      expect(office.name).toBe('office_with_id')
      expect(office.points.map((point) => point.y)).toEqual([0, 0, 0, 0])
    })

    it('resolves office names when ids come back with the analytics', async () => {
      getAutoPatchDeploymentAnalyticsApi.mockResolvedValue({
        remoteOfficeIds: [3, 3, 4],
        remoteOfficeSummary: { 3: { statusdata: { successful: 1 } } },
      })
      getRemoteOfficesApi.mockResolvedValue({
        items: [
          { id: 3, name: 'London' },
          { id: 4, name: 'Berlin' },
        ],
      })
      const wrapper = factory()
      await flushPromises()
      expect(getRemoteOfficesApi).toHaveBeenCalledWith({ ids: [3, 4] }, undefined, undefined, {
        archived: true,
      })
      expect(officeChart(wrapper).props('data')[0].name).toBe('London')
    })

    it('does not look offices up when the analytics carry no ids', async () => {
      getAutoPatchDeploymentAnalyticsApi.mockResolvedValue({ remoteOfficeIds: [] })
      factory()
      await flushPromises()
      expect(getRemoteOfficesApi).not.toHaveBeenCalled()
    })

    it('falls back to a generic office label when the lookup fails', async () => {
      getAutoPatchDeploymentAnalyticsApi.mockResolvedValue({
        remoteOfficeIds: [3],
        remoteOfficeSummary: { 3: { statusdata: { successful: 1 } } },
      })
      getRemoteOfficesApi.mockRejectedValue(new Error('lookup failed'))
      const wrapper = factory()
      await flushPromises()
      expect(officeChart(wrapper).props('data')[0].name).toBe('office_with_id')
    })

    it('tolerates a lookup response with no items', async () => {
      getAutoPatchDeploymentAnalyticsApi.mockResolvedValue({
        remoteOfficeIds: [3],
        remoteOfficeSummary: { 3: {} },
      })
      getRemoteOfficesApi.mockResolvedValue({})
      const wrapper = factory()
      await flushPromises()
      expect(officeChart(wrapper).props('data')[0].name).toBe('office_with_id')
    })
  })
})
