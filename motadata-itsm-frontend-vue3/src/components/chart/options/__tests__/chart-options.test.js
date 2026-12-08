import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('moment', () => ({
  default: vi.fn(() => ({ format: () => '2025-01-01' })),
}))
vi.mock('lodash/merge', () => ({ default: (...args) => Object.assign({}, ...args) }))
vi.mock('../chart-common-options', () => ({
  default: vi.fn(() => ({
    chart: { type: 'line' },
    legend: {},
    xAxis: {},
    yAxis: {},
    plotOptions: {},
  })),
  pointPercentage: vi.fn(() => 12.34),
}))
vi.mock('file-saver', () => ({ saveAs: vi.fn() }))
vi.mock('@components/chart/helper', () => ({
  WidgetTypeConstants: {
    STACKED_VERTICAL_BAR: 'StackedVerticalBar',
    VERTICAL_BAR: 'column',
    STACKED_HORIZONTAL_BAR: 'StackedHorizontalBar',
    HORIZONTAL_BAR: 'bar',
    HORIZONTAL: 'Horizontal',
    STACKED_AREA: 'StackedArea',
    SANKEY: 'Sankey',
    STACKED_LINE: 'StackedLine',
    PIE: 'pie',
    AREA: 'area',
    LINE: 'line',
    DONUT: 'donut',
    STACKED_COLUMN: 'stackedcolumn',
    GROUPED_BAR: 'groupedbar',
    MULTI_LINE: 'multiline',
    HEAT_MAP: 'heatmap',
  },
  FontSizeMap: { small: '11px', medium: '13px', large: '15px' },
}))
vi.mock('@src/modules/dashboard/dashboard-api.js', () => ({
  downloadWidgetApi: vi.fn(),
}))

import { downloadWidgetApi } from '@src/modules/dashboard/dashboard-api.js'
import { saveAs } from 'file-saver'
import ChartOptions from '../chart-options.vue'

describe('ChartOptions', () => {
  const defaultProps = {
    data: [{ name: 'S1', data: [1, 2, 3] }],
  }

  it('renders without errors', () => {
    const wrapper = mount(ChartOptions, {
      props: defaultProps,
      slots: { default: '<div class="chart-slot" />' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('provides options to slot', () => {
    const wrapper = mount(ChartOptions, {
      props: defaultProps,
      slots: {
        default: `<template #default="{ options }">
          <div class="has-options" />
        </template>`,
      },
    })
    expect(wrapper.find('.has-options').exists()).toBe(true)
  })

  it('defaults widgetType to line', () => {
    const wrapper = mount(ChartOptions, { props: defaultProps })
    expect(wrapper.props('widgetType')).toBe('line')
  })

  it('defaults enableDataLabels to true', () => {
    const wrapper = mount(ChartOptions, { props: defaultProps })
    expect(wrapper.props('enableDataLabels')).toBe(true)
  })

  it('defaults enableExport to true', () => {
    const wrapper = mount(ChartOptions, { props: defaultProps })
    expect(wrapper.props('enableExport')).toBe(true)
  })

  it('defaults serverSideZoom to true', () => {
    const wrapper = mount(ChartOptions, { props: defaultProps })
    expect(wrapper.props('serverSideZoom')).toBe(true)
  })

  it('computes appliedChartType as spline for line widgetType', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'line' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.appliedChartType).toBe('spline')
  })

  it('computes appliedChartType as pie for pie widgetType', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'pie' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.appliedChartType).toBe('pie')
  })

  it('computes appliedChartType as sankey for Sankey widgetType', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'Sankey' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.appliedChartType).toBe('sankey')
  })

  it('computes appliedChartType as bar by default for HORIZONTAL_BAR', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'bar' },
    })
    expect(wrapper.vm.$.setupState.appliedChartType).toBe('bar')
  })

  it('computes appliedChartType as column when vertical is true', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'bar', vertical: true },
    })
    expect(wrapper.vm.$.setupState.appliedChartType).toBe('column')
  })

  it.each([
    ['donut', 'pie'],
    ['stackedcolumn', 'column'],
    ['groupedbar', 'bar'],
    ['multiline', 'spline'],
    ['heatmap', 'heatmap'],
  ])('maps dashboard type %s to %s', (widgetType, expected) => {
    const wrapper = mount(ChartOptions, { props: { ...defaultProps, widgetType } })
    expect(wrapper.vm.$.setupState.appliedChartType).toBe(expected)
  })

  it('stacks a stackedcolumn without the stacked prop', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'stackedcolumn' },
    })
    expect(wrapper.vm.$.setupState.options.plotOptions.series.stacking).toBe('normal')
  })

  it('hollows a donut and leaves a pie solid', () => {
    const donut = mount(ChartOptions, { props: { ...defaultProps, widgetType: 'donut' } })
    const pie = mount(ChartOptions, { props: { ...defaultProps, widgetType: 'pie' } })
    expect(donut.vm.$.setupState.options.plotOptions.pie.innerSize).toBe('60%')
    expect(pie.vm.$.setupState.options.plotOptions.pie.innerSize).toBeUndefined()
  })

  it('gives a heatmap its row categories and a colour axis', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'heatmap', yCategories: ['High', 'Low'] },
    })
    const options = wrapper.vm.$.setupState.options
    expect(options.yAxis.categories).toEqual(['High', 'Low'])
    expect(options.colorAxis.min).toBe(0)
  })

  it('computes appliedChartType as areaspline for STACKED_AREA', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'StackedArea' },
    })
    expect(wrapper.vm.$.setupState.appliedChartType).toBe('areaspline')
  })

  it('computes appliedChartType as spline for STACKED_LINE', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'StackedLine' },
    })
    expect(wrapper.vm.$.setupState.appliedChartType).toBe('spline')
  })

  it('computes appliedChartType as areaspline for AREA', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'area' },
    })
    expect(wrapper.vm.$.setupState.appliedChartType).toBe('areaspline')
  })

  it('falls back to chartType=line as spline', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'unknown', chartType: 'line' },
    })
    expect(wrapper.vm.$.setupState.appliedChartType).toBe('spline')
  })

  it('falls back to chartType=area as areaspline', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'unknown', chartType: 'area' },
    })
    expect(wrapper.vm.$.setupState.appliedChartType).toBe('areaspline')
  })

  it('falls back to chartType value when not handled', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'unknown', chartType: 'spline' },
    })
    expect(wrapper.vm.$.setupState.appliedChartType).toBe('spline')
  })

  it('computes options merging additional series', () => {
    const wrapper = mount(ChartOptions, {
      props: {
        ...defaultProps,
        additionalSeries: [{ name: 'Add', data: [4] }],
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.options).toBeDefined()
  })

  it('computes options with additionalSeries as object', () => {
    const wrapper = mount(ChartOptions, {
      props: {
        ...defaultProps,
        additionalSeries: { name: 'X', data: [1] },
      },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('options handles enableLegend with custom legendOptions', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, enableLegend: true, legendOptions: { align: 'left' } },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('options handles dateTime mode', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, dateTime: true },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('options handles height prop', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, height: 400 },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('options handles unit prop', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, unit: 'ms' },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('options handles maxY prop', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, maxY: 100 },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('options handles allowDecimal false', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, allowDecimal: false },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('options handles stacked mode', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, stacked: true },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('options handles widget with chartOptions and labelProperty', () => {
    const wrapper = mount(ChartOptions, {
      props: {
        ...defaultProps,
        widget: {
          widgetProperties: {
            chartOptions: { custom: true },
            labelProperty: { rotation: 45, ellipsisEnabled: true },
          },
          name: 'My Widget',
        },
      },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('lets rotated column labels overlap so adjacent columns keep both', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'column', vertical: true },
    })
    const dataLabels = wrapper.vm.$.setupState.options.plotOptions.series.dataLabels
    expect(dataLabels.rotation).toBe(-90)
    expect(dataLabels.allowOverlap).toBe(true)
  })

  it('leaves stacked column labels unrotated', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'column', vertical: true, stacked: true },
    })
    const dataLabels = wrapper.vm.$.setupState.options.plotOptions.series.dataLabels
    expect(dataLabels.rotation).toBeUndefined()
    expect(dataLabels.allowOverlap).toBeUndefined()
  })

  it('options handles disableDataPointClick', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, disableDataPointClick: true },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('options handles enableDataLabels false', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, enableDataLabels: false },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('options handles hideXAxis', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, hideXAxis: true },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('options handles pieInnerSize for pie chart', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widgetType: 'pie', pieInnerSize: '50%' },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('options handles categories', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, categories: ['A', 'B'] },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('options handles enableExport false', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, enableExport: false },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('options handles enabledCustomDownload', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, enabledCustomDownload: true },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  it('handles widget with empty widgetProperties', () => {
    const wrapper = mount(ChartOptions, {
      props: { ...defaultProps, widget: { widgetProperties: {} } },
    })
    expect(wrapper.vm.$.setupState.options).toBeDefined()
  })

  describe('formatters and handlers', () => {
    const optionsOf = (props) =>
      mount(ChartOptions, { props: { ...defaultProps, ...props } }).vm.$.setupState.options

    it('column data labels combine formatted value and percentage and rotate', () => {
      const { dataLabels } = optionsOf({ widgetType: 'column', vertical: true }).plotOptions.series
      expect(dataLabels).toMatchObject({ enabled: true, rotation: -90, crop: false })
      const point = { index: 1, y: 7, series: { userOptions: { formattedValues: ['a', 'b'] } } }
      expect(dataLabels.formatter.call({ point })).toBe('b (12.3%)')
      const raw = { index: 0, y: 7, series: { userOptions: {} } }
      expect(dataLabels.formatter.call({ point: raw })).toBe('7 (12.3%)')
    })

    it('does not rotate labels for stacked columns and omits labels when disabled', () => {
      const stacked = optionsOf({ widgetType: 'stackedcolumn' }).plotOptions.series.dataLabels
      expect(stacked.rotation).toBeUndefined()
      const off = optionsOf({ enableDataLabels: false }).plotOptions.series
      expect(off.dataLabels).toBeUndefined()
    })

    it('sets minPointLength per chart type', () => {
      expect(optionsOf({ widgetType: 'bar' }).plotOptions.series.minPointLength).toBe(2)
      expect(
        optionsOf({ widgetType: 'column', vertical: true }).plotOptions.series.minPointLength
      ).toBe(1)
      expect(optionsOf({ widgetType: 'line' }).plotOptions.series.minPointLength).toBeUndefined()
    })

    it('nulls the point click handler only when data point click is disabled', () => {
      const off = optionsOf({ disableDataPointClick: true }).plotOptions.series.point.events
      expect(off.click).toBeNull()
      const on = optionsOf({}).plotOptions.series.point.events
      expect('click' in on).toBe(false)
    })

    it('mouseOver recolours out-of-range points and restores in-range ones', () => {
      const { mouseOver } = optionsOf({}).plotOptions.series.point.events
      const update = vi.fn()
      const series = { color: 'blue', options: { isOutOfRange: [false, true] } }
      mouseOver({ target: { index: 1, series, update } })
      expect(update).toHaveBeenLastCalledWith({ color: 'var(--secondary-red)' })
      mouseOver({ target: { index: 0, series, update } })
      expect(update).toHaveBeenLastCalledWith({ color: 'blue' })
      update.mockClear()
      mouseOver({ target: { index: 0, series: { options: {} }, update } })
      expect(update).not.toHaveBeenCalled()
    })

    it('pie label formatter prints name, value and percentage', () => {
      const pie = optionsOf({ widgetType: 'pie' }).plotOptions.pie
      const point = {
        index: 0,
        name: 'Open',
        y: 5,
        percentage: 41.666,
        series: { userOptions: { formattedValues: ['5 tickets'] } },
      }
      expect(pie.dataLabels.formatter.call({ point })).toBe('Open: 5 tickets (41.7%)')
      const plain = { ...point, series: { userOptions: {} } }
      expect(pie.dataLabels.formatter.call({ point: plain })).toBe('Open: 5 (41.7%)')
    })

    it('applies ellipsis styling and rotation to pie labels from widget properties', () => {
      const pie = optionsOf({
        widgetType: 'pie',
        widget: { widgetProperties: { labelProperty: { rotation: 45, ellipsisEnabled: true } } },
      }).plotOptions.pie
      expect(pie.dataLabels.rotation).toBe(45)
      expect(pie.dataLabels.style).toMatchObject({
        whiteSpace: 'nowrap',
        textOverflow: 'ellipsis',
      })
      const plain = optionsOf({ widgetType: 'pie' }).plotOptions.pie
      expect(plain.dataLabels.rotation).toBe(0)
      expect(plain.dataLabels.style.whiteSpace).toBeUndefined()
    })

    it('heatmap formatters read value and look up the row category', () => {
      const options = optionsOf({ widgetType: 'heatmap', yCategories: ['High', 'Low'] })
      expect(options.plotOptions.heatmap.dataLabels.formatter.call({ point: { value: 9 } })).toBe(9)
      expect(options.tooltip.formatter.call({ point: { category: 'Mon', y: 1, value: 4 } })).toBe(
        'Mon<br/>Low: <b>4</b>'
      )
    })

    it('disables exporting entirely when enableExport is false', () => {
      expect(optionsOf({ enableExport: false }).exporting).toEqual({ enabled: false })
    })

    it('exposes only the default export menu without custom download', () => {
      const exporting = optionsOf({ widget: { name: 'W', widgetProperties: {} } }).exporting
      expect(exporting).toMatchObject({
        enabled: true,
        fallbackToExportServer: false,
        filename: 'W',
      })
      expect(exporting.menuItemDefinitions).toBeUndefined()
    })

    it('custom XLS and CSV downloads call the API and save the file', async () => {
      const blob = { blob: true }
      downloadWidgetApi.mockResolvedValue(blob)
      const filters = { f: 1 }
      const { menuItemDefinitions } = optionsOf({
        enabledCustomDownload: true,
        filters,
        widget: { id: 7, name: 'W', widgetProperties: {} },
      }).exporting
      await menuItemDefinitions.downloadXLS.onclick()
      expect(downloadWidgetApi).toHaveBeenLastCalledWith(filters, 7, 'excel')
      await vi.waitFor(() => expect(saveAs).toHaveBeenLastCalledWith(blob, 'W-2025-01-01.xlsx'))
      await menuItemDefinitions.downloadCSV.onclick()
      expect(downloadWidgetApi).toHaveBeenLastCalledWith(filters, 7, 'csv')
      await vi.waitFor(() => expect(saveAs).toHaveBeenLastCalledWith(blob, 'W-2025-01-01.csv'))
    })

    it('does not save a file when the download API rejects', async () => {
      saveAs.mockClear()
      downloadWidgetApi.mockRejectedValue(new Error('boom'))
      const { menuItemDefinitions } = optionsOf({
        enabledCustomDownload: true,
        widget: { id: 7, name: 'W', widgetProperties: {} },
      }).exporting
      await expect(menuItemDefinitions.downloadCSV.onclick()).rejects.toThrow('boom')
      expect(saveAs).not.toHaveBeenCalled()
    })
  })
})
