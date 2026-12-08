import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const { getAutoPatchTestAnalyticsApi, getRemoteOfficesApi } = vi.hoisted(() => ({
  getAutoPatchTestAnalyticsApi: vi.fn(),
  getRemoteOfficesApi: vi.fn(),
}))

vi.mock('@/modules/patch/patch-api', () => ({ getAutoPatchTestAnalyticsApi }))
vi.mock('@/modules/patch-management/api/remote-office-api', () => ({ getRemoteOfficesApi }))
vi.mock('../automatic-patch-test-status.vue', () => ({
  default: { name: 'AutomaticPatchTestStatus', props: ['data'], template: '<div />' },
}))
vi.mock('../patch-test-severity-distribution.vue', () => ({
  default: { name: 'PatchTestSeverityDistribution', props: ['data'], template: '<div />' },
}))
vi.mock('../patch-test-results-over-time.vue', () => ({
  default: { name: 'PatchTestResultsOverTime', props: ['data'], template: '<div />' },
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

const factory = (patchTest = { id: 7 }) =>
  shallowMount(AnalyticsTab, {
    props: { patchTest },
    global: { stubs: { FlotoDropdownPicker: PickerStub, FlotoContentLoader: LoaderStub } },
  })

const statusChart = (w) => w.findComponent({ name: 'AutomaticPatchTestStatus' })
const severityChart = (w) => w.findComponent({ name: 'PatchTestSeverityDistribution' })
const resultsChart = (w) => w.findComponent({ name: 'PatchTestResultsOverTime' })
const metricValues = (w) => w.findAll('.text-xl').map((el) => el.text())

describe('AutoPatchTestAnalyticsTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getAutoPatchTestAnalyticsApi.mockResolvedValue({})
    getRemoteOfficesApi.mockResolvedValue({ items: [] })
  })

  describe('rendering', () => {
    it('mounts without error', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.exists()).toBe(true)
    })

    it('is named AutoPatchTestAnalyticsTab', () => {
      expect(AnalyticsTab.name).toBe('AutoPatchTestAnalyticsTab')
    })

    it('renders the three charts', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(statusChart(wrapper).exists()).toBe(true)
      expect(severityChart(wrapper).exists()).toBe(true)
      expect(resultsChart(wrapper).exists()).toBe(true)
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
  })

  describe('fetching', () => {
    it('requests analytics for the test on mount, defaulting to last 7 days', async () => {
      factory({ id: 42 })
      await flushPromises()
      expect(getAutoPatchTestAnalyticsApi).toHaveBeenCalledWith(42, 'LAST_7_DAYS')
    })

    it('does not fetch when the test has no id', async () => {
      factory({})
      await flushPromises()
      expect(getAutoPatchTestAnalyticsApi).not.toHaveBeenCalled()
    })

    it('fetches exactly once on mount', async () => {
      factory()
      await flushPromises()
      expect(getAutoPatchTestAnalyticsApi).toHaveBeenCalledTimes(1)
    })

    it.each([
      ['today', 'TODAY'],
      ['last_15_days', 'LAST_15_DAYS'],
      ['last_30_days', 'LAST_30_DAYS'],
      ['this_week', 'THIS_WEEK'],
      ['this_month', 'THIS_MONTH'],
    ])('refetches with %s mapped to %s', async (key, apiValue) => {
      const wrapper = factory()
      await flushPromises()
      wrapper.findComponent(PickerStub).vm.$emit('update:modelValue', key)
      await flushPromises()
      expect(getAutoPatchTestAnalyticsApi).toHaveBeenLastCalledWith(7, apiValue)
    })

    it('falls back to last 7 days for an unrecognised filter', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.findComponent(PickerStub).vm.$emit('update:modelValue', 'nonsense')
      await flushPromises()
      expect(getAutoPatchTestAnalyticsApi).toHaveBeenLastCalledWith(7, 'LAST_7_DAYS')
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
        getAutoPatchTestAnalyticsApi.mockRejectedValue(new Error('boom'))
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
      expect(metricValues(wrapper)).toEqual(['0', '0', '0', '0', '0.00%', '0'])
    })

    it('renders each metric in its own slot', async () => {
      getAutoPatchTestAnalyticsApi.mockResolvedValue({
        patchesTested: 1,
        successfullyTested: 2,
        failedTests: 3,
        inProgressTests: 4,
        autoApprovedPercentage: 75,
        activeTests: 6,
      })
      const wrapper = factory()
      await flushPromises()
      expect(metricValues(wrapper)).toEqual(['1', '2', '3', '4', '75.00%', '6'])
    })

    it('formats counts with thousands separators', async () => {
      getAutoPatchTestAnalyticsApi.mockResolvedValue({ patchesTested: 12345 })
      const wrapper = factory()
      await flushPromises()
      expect(metricValues(wrapper)[0]).toBe('12,345')
    })

    it('coerces a numeric string count before formatting it', async () => {
      getAutoPatchTestAnalyticsApi.mockResolvedValue({ patchesTested: '12345' })
      const wrapper = factory()
      await flushPromises()
      expect(metricValues(wrapper)[0]).toBe('12,345')
    })
  })

  describe('test status chart', () => {
    it('always plots all seven statuses, even at zero', async () => {
      const wrapper = factory()
      await flushPromises()
      const data = statusChart(wrapper).props('data')
      expect(data).toHaveLength(7)
      data.forEach((slice) => expect(slice.y).toBe(0))
    })

    it('reads each status off the global summary', async () => {
      getAutoPatchTestAnalyticsApi.mockResolvedValue({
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

    // Note the key differs from the deployment tab, which reads severityWiseCount.
    it('reads the counts off severityCount', async () => {
      getAutoPatchTestAnalyticsApi.mockResolvedValue({
        severityCount: { critical: 9, low: 2 },
      })
      const wrapper = factory()
      await flushPromises()
      expect(
        severityChart(wrapper)
          .props('data')
          .map((s) => s.y)
      ).toEqual([9, 0, 0, 2, 0])
    })

    it('ignores a severityWiseCount payload, which belongs to the deployment tab', async () => {
      getAutoPatchTestAnalyticsApi.mockResolvedValue({
        severityWiseCount: { critical: 9 },
      })
      const wrapper = factory()
      await flushPromises()
      expect(
        severityChart(wrapper)
          .props('data')
          .map((s) => s.y)
      ).toEqual([0, 0, 0, 0, 0])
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

  describe('results over time chart', () => {
    it('plots nothing when there is no remote office summary', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(resultsChart(wrapper).props('data')).toEqual([])
    })

    it('maps each office to the execution status points', async () => {
      getAutoPatchTestAnalyticsApi.mockResolvedValue({
        remoteOfficeSummary: {
          3: { statusdata: { successful: 5, failed: 2, installing: 1, other: 4 } },
        },
      })
      const wrapper = factory()
      await flushPromises()
      const [office] = resultsChart(wrapper).props('data')
      expect(office.name).toBe('office_with_id')
      expect(office.points.map((point) => point.key)).toEqual([
        'successful',
        'failed',
        'installing',
        'other',
      ])
      expect(office.points.map((point) => point.y)).toEqual([5, 2, 1, 4])
    })

    it('resolves office names when ids come back with the analytics', async () => {
      getAutoPatchTestAnalyticsApi.mockResolvedValue({
        remoteOfficeIds: [3, 3],
        remoteOfficeSummary: { 3: { statusdata: { successful: 1 } } },
      })
      getRemoteOfficesApi.mockResolvedValue({ items: [{ id: 3, name: 'London' }] })
      const wrapper = factory()
      await flushPromises()
      expect(getRemoteOfficesApi).toHaveBeenCalledWith({ ids: [3] }, undefined, undefined, {
        archived: true,
      })
      expect(resultsChart(wrapper).props('data')[0].name).toBe('London')
    })

    it('resets the office map when the analytics carry no ids', async () => {
      getAutoPatchTestAnalyticsApi.mockResolvedValue({
        remoteOfficeSummary: { 3: {} },
      })
      const wrapper = factory()
      await flushPromises()
      expect(getRemoteOfficesApi).not.toHaveBeenCalled()
      expect(resultsChart(wrapper).props('data')[0].name).toBe('office_with_id')
    })

    it('falls back to a generic office label when the lookup fails', async () => {
      getAutoPatchTestAnalyticsApi.mockResolvedValue({
        remoteOfficeIds: [3],
        remoteOfficeSummary: { 3: { statusdata: { successful: 1 } } },
      })
      getRemoteOfficesApi.mockRejectedValue(new Error('lookup failed'))
      const wrapper = factory()
      await flushPromises()
      expect(resultsChart(wrapper).props('data')[0].name).toBe('office_with_id')
    })
  })
})
