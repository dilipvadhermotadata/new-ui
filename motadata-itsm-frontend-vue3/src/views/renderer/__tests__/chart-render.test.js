import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const route = vi.hoisted(() => ({ query: {} }))
const getReportPreviewOnlyApi = vi.hoisted(() => vi.fn())
const buildChartSeries = vi.hoisted(() => vi.fn())

vi.mock('vue-router', () => ({ useRoute: () => route }))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@components/chart/helper.js', () => ({
  WidgetTypeConstants: { VERTICAL_BAR: 'vertical_bar' },
}))
vi.mock('@components/chart/chart-series-builder.js', () => ({ default: buildChartSeries }))
vi.mock('@modules/reports/reports-api', () => ({ getReportPreviewOnlyApi }))
vi.mock('@components/chart/options/chart-options.vue', () => ({
  default: {
    name: 'ChartOptions',
    props: ['data', 'widgetType', 'widget', 'vertical', 'enableExport', 'categories'],
    template: '<div class="chart-options-stub"><slot :options="{ series: seriesFor }" /></div>',
    computed: {
      seriesFor() {
        return (this.data || []).length ? [{ data: [1] }] : []
      },
    },
  },
}))
vi.mock('@components/chart/chart.vue', () => ({
  default: {
    name: 'Chart',
    props: ['options', 'callback'],
    template: '<div class="chart-stub" />',
  },
}))

// The global FlotoNoData stub renders the default slot only; the no-data copy lives in
// its named "message" slot, so it needs a local stub to be visible at all.
const stubs = {
  FlotoNoData: {
    name: 'FlotoNoData',
    template: '<div class="no-data"><slot name="message" /></div>',
  },
}

import ChartRender from '../chart-render.vue'

const errors = []
const mountRender = () =>
  mount(ChartRender, { global: { stubs, config: { errorHandler: (e) => errors.push(e) } } })

describe('chart-render.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    errors.length = 0
    route.query = { moduleName: 'request', token: 'tok', reportId: '9', chartType: 'pie' }
    getReportPreviewOnlyApi.mockResolvedValue({ rows: [] })
    buildChartSeries.mockReturnValue({ series: [{ name: 's', data: [1] }], categories: ['a'] })
  })

  describe('required query params', () => {
    it('fetches the preview once the route carries all three', async () => {
      mountRender()
      await flushPromises()
      expect(getReportPreviewOnlyApi).toHaveBeenCalledTimes(1)
      expect(errors).toHaveLength(0)
    })

    it.each(['moduleName', 'token', 'reportId'])(
      'refuses to render without %s, rather than calling the api unauthenticated',
      (param) => {
        delete route.query[param]
        expect(() => mountRender()).toThrow('Params moduleName, token, reportId is required')
        expect(getReportPreviewOnlyApi).not.toHaveBeenCalled()
      }
    )
  })

  describe('the preview request', () => {
    it('asks the report module for the preview, not the dashboard one', async () => {
      mountRender()
      await flushPromises()
      expect(getReportPreviewOnlyApi).toHaveBeenCalledWith('report', expect.any(Object))
    })

    it('forwards the whole query through', async () => {
      mountRender()
      await flushPromises()
      expect(getReportPreviewOnlyApi.mock.calls[0][1]).toMatchObject({
        moduleName: 'request',
        token: 'tok',
        reportId: '9',
        chartType: 'pie',
      })
    })

    it('coerces the date range to numbers, since query params arrive as strings', async () => {
      route.query = { ...route.query, startDate: '1700000000000', endDate: '1700086400000' }
      mountRender()
      await flushPromises()
      expect(getReportPreviewOnlyApi.mock.calls[0][1]).toMatchObject({
        startDate: 1700000000000,
        endDate: 1700086400000,
      })
    })

    it('omits the date range entirely when the route carries none', async () => {
      mountRender()
      await flushPromises()
      const sent = getReportPreviewOnlyApi.mock.calls[0][1]
      expect('startDate' in sent).toBe(false)
      expect('endDate' in sent).toBe(false)
    })
  })

  describe('once the preview resolves', () => {
    it('builds the series for the chart type named in the route', async () => {
      mountRender()
      await flushPromises()
      expect(buildChartSeries).toHaveBeenCalledWith({ rows: [] }, 'pie')
    })

    it('hands the built series and categories to the chart options', async () => {
      const wrapper = mountRender()
      await flushPromises()
      const options = wrapper.findComponent({ name: 'ChartOptions' })
      expect(options.props('data')).toEqual([{ name: 's', data: [1] }])
      expect(options.props('categories')).toEqual(['a'])
      expect(options.props('widgetType')).toBe('pie')
    })

    it('never offers export — this render is screenshotted, not interacted with', async () => {
      const wrapper = mountRender()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ChartOptions' }).props('enableExport')).toBe(false)
    })

    it('substitutes an empty categories list when the builder returns none', async () => {
      buildChartSeries.mockReturnValue({ series: [{ data: [1] }] })
      const wrapper = mountRender()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ChartOptions' }).props('categories')).toEqual([])
    })

    it('renders the chart', async () => {
      const wrapper = mountRender()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'Chart' }).exists()).toBe(true)
    })

    // chart-render.vue:24 binds :callback="onChartRendered", which is defined nowhere in
    // <script setup>. Pinned as-is so a future definition shows up as a failure here.
    it('passes no render callback — the bound handler does not exist', async () => {
      const wrapper = mountRender()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'Chart' }).props('callback')).toBeUndefined()
    })

    // Unlike dashboard-chart-render.vue, this one has no `if (preview.noData)` short
    // circuit, so an empty report is fed to the builder like any other.
    it('still builds a series from a no-data preview', async () => {
      getReportPreviewOnlyApi.mockResolvedValue({ noData: true })
      const wrapper = mountRender()
      await flushPromises()
      expect(buildChartSeries).toHaveBeenCalledWith({ noData: true }, 'pie')
      expect(wrapper.text()).not.toContain('no_chart_data')
    })

    it('shows a building placeholder while the options yield no series', async () => {
      buildChartSeries.mockReturnValue({ series: [], categories: [] })
      const wrapper = mountRender()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'Chart' }).exists()).toBe(false)
      expect(wrapper.text()).toContain('Building Chart...')
    })
  })

  describe('orientation', () => {
    it('renders a vertical bar chart vertically', async () => {
      route.query = { ...route.query, chartType: 'vertical_bar' }
      const wrapper = mountRender()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ChartOptions' }).props('vertical')).toBe(true)
    })

    it('leaves every other chart type horizontal', async () => {
      const wrapper = mountRender()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ChartOptions' }).props('vertical')).toBe(false)
    })
  })

  describe('failure', () => {
    it('shows the no-chart-data message instead of an empty white frame', async () => {
      getReportPreviewOnlyApi.mockRejectedValue(new Error('403'))
      const wrapper = mountRender()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ChartOptions' }).exists()).toBe(false)
      expect(wrapper.text()).toContain('no_chart_data')
    })

    it('swallows the api error rather than surfacing it to the error handler', async () => {
      getReportPreviewOnlyApi.mockRejectedValue(new Error('403'))
      mountRender()
      await flushPromises()
      expect(errors).toHaveLength(0)
    })
  })

  it('renders nothing until the preview arrives', () => {
    getReportPreviewOnlyApi.mockReturnValue(new Promise(() => {}))
    const wrapper = mountRender()
    expect(wrapper.findComponent({ name: 'ChartOptions' }).exists()).toBe(false)
    expect(wrapper.text()).not.toContain('no_chart_data')
  })
})
