import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const { mockMerge, mockHighcharts, originalReset } = vi.hoisted(() => {
  const mockMerge = vi.fn((a, b) => ({ ...a, ...b }))
  const mockHighcharts = {
    merge: mockMerge,
    setOptions: vi.fn(),
    Pointer: { prototype: { reset: vi.fn() } },
    Point: { prototype: {} },
    charts: [],
  }
  const originalReset = mockHighcharts.Pointer.prototype.reset
  return { mockMerge, mockHighcharts, originalReset }
})

vi.mock('highcharts', () => ({ default: mockHighcharts }))
vi.mock('highcharts/highcharts-more', () => ({}))
vi.mock('highcharts/modules/solid-gauge', () => ({}))
vi.mock('highcharts/modules/sankey', () => ({}))
vi.mock('highcharts/modules/heatmap', () => ({}))
vi.mock('highcharts/modules/no-data-to-display', () => ({}))
vi.mock('highcharts/modules/drilldown', () => ({}))
vi.mock('highcharts/modules/exporting', () => ({}))
vi.mock('highcharts/modules/export-data', () => ({}))
vi.mock('highcharts/modules/offline-exporting', () => ({}))
vi.mock('highcharts/modules/boost', () => ({}))
vi.mock('highcharts/modules/accessibility', () => ({}))
vi.mock('jspdf', () => ({ jsPDF: class {} }))
vi.mock('svg2pdf.js', () => ({}))

vi.mock('../highchart.vue', () => ({
  default: {
    name: 'HighchartComponent',
    props: ['options', 'highcharts'],
    template: '<div class="highchart-stub" />',
    expose: ['chart'],
  },
}))

import ChartComponent from '../chart.vue'

describe('ChartComponent', () => {
  const options = { chart: { type: 'bar' }, series: [{ data: [1, 2, 3] }] }

  it('renders without errors', () => {
    const wrapper = mount(ChartComponent, {
      props: { options },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders HighchartComponent', () => {
    const wrapper = mount(ChartComponent, {
      props: { options },
    })
    expect(wrapper.findComponent({ name: 'HighchartComponent' }).exists()).toBe(true)
  })

  it('chartOptions merges options with syncGroup false by default', () => {
    const wrapper = mount(ChartComponent, {
      props: { options },
    })
    const state = wrapper.vm.$.setupState
    expect(mockMerge).toHaveBeenCalledWith(options, expect.objectContaining({ syncGroup: false }))
  })

  it('chartOptions includes xAxis events when syncGroup provided', () => {
    const wrapper = mount(ChartComponent, {
      props: { options, syncGroup: 'group1' },
    })
    const state = wrapper.vm.$.setupState
    expect(mockMerge).toHaveBeenCalledWith(
      options,
      expect.objectContaining({
        syncGroup: 'group1',
        xAxis: expect.objectContaining({ crosshair: true }),
      })
    )
  })

  it('hc computed returns Highcharts', () => {
    const wrapper = mount(ChartComponent, {
      props: { options },
    })
    const state = wrapper.vm.$.setupState
    expect(state.hc).toBe(mockHighcharts)
  })

  it('exposes showSeries and resetPointer', () => {
    const wrapper = mount(ChartComponent, { props: { options } })
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.showSeries).toBe('function')
    expect(typeof exposed.resetPointer).toBe('function')
  })

  it('showSeries calls show on each series', () => {
    const wrapper = mount(ChartComponent, { props: { options } })
    const showFns = [vi.fn(), vi.fn()]
    wrapper.vm.$.setupState.chartRef = {
      chart: {
        series: showFns.map((show) => ({ show })),
      },
    }
    wrapper.vm.$.exposed.showSeries()
    showFns.forEach((fn) => expect(fn).toHaveBeenCalled())
  })

  it('showSeries handles null chartRef gracefully', () => {
    const wrapper = mount(ChartComponent, { props: { options } })
    wrapper.vm.$.setupState.chartRef = null
    expect(() => wrapper.vm.$.exposed.showSeries()).not.toThrow()
  })

  it('resetPointer calls reset with true', () => {
    const wrapper = mount(ChartComponent, { props: { options } })
    const reset = vi.fn()
    wrapper.vm.$.setupState.chartRef = { chart: { pointer: { reset } } }
    wrapper.vm.$.exposed.resetPointer()
    expect(reset).toHaveBeenCalledWith(true)
  })

  it('resetPointer handles null chartRef', () => {
    const wrapper = mount(ChartComponent, { props: { options } })
    wrapper.vm.$.setupState.chartRef = null
    expect(() => wrapper.vm.$.exposed.resetPointer()).not.toThrow()
  })

  it('chartOptions has syncGroup string when set', () => {
    const wrapper = mount(ChartComponent, { props: { options, syncGroup: 'g' } })
    expect(mockMerge).toHaveBeenCalledWith(options, expect.objectContaining({ syncGroup: 'g' }))
  })

  it('registers a downloadPDF override that lazy-loads jsPDF on click', async () => {
    delete window.jspdf
    mount(ChartComponent, { props: { options } })
    const pdfDef = mockHighcharts.setOptions.mock.calls
      .map(([o]) => o?.exporting?.menuItemDefinitions?.downloadPDF)
      .find(Boolean)
    expect(pdfDef).toBeTruthy()
    // built-in localized label is preserved, not hardcoded
    expect(pdfDef.textKey).toBe('downloadPDF')
    // clicking loads jsPDF then triggers the offline PDF export
    const exportChartLocal = vi.fn()
    await pdfDef.onclick.call({ exportChartLocal })
    expect(window.jspdf).toBeTruthy()
    expect(exportChartLocal).toHaveBeenCalledWith({ type: 'application/pdf' })
  })

  describe('highcharts prototype overrides', () => {
    beforeEach(() => {
      vi.useFakeTimers()
      originalReset.mockClear()
      // overrides are installed in setup(), so each mount wraps whatever reset is current
      mockHighcharts.Pointer.prototype.reset = originalReset
      mount(ChartComponent, { props: { options } })
    })

    afterEach(() => {
      vi.clearAllTimers()
      vi.useRealTimers()
    })

    it('Pointer.reset is a no-op for a synced group unless forced', () => {
      vi.useFakeTimers()
      originalReset.mockClear()
      const ctx = { chart: { userOptions: { syncGroup: 'g' } } }
      expect(mockHighcharts.Pointer.prototype.reset.call(ctx, false)).toBeUndefined()
      vi.runAllTimers()
      vi.useRealTimers()
      expect(originalReset).not.toHaveBeenCalled()
    })

    it('Pointer.reset defers the original reset when forced or syncGroup is false', () => {
      vi.useFakeTimers()
      originalReset.mockClear()
      const pointerReset = mockHighcharts.Pointer.prototype.reset
      const ctx = { chart: { userOptions: { syncGroup: false } }, options: {} }
      const result = pointerReset.call(ctx, false)
      expect(result).toBeUndefined()
      vi.runAllTimers()
      vi.useRealTimers()
      expect(originalReset).toHaveBeenCalledTimes(1)
    })

    it('Pointer.reset defers the original reset when forced', () => {
      vi.useFakeTimers()
      originalReset.mockClear()
      const ctx = { chart: { userOptions: { syncGroup: 'g' } } }
      mockHighcharts.Pointer.prototype.reset.call(ctx, true)
      vi.runAllTimers()
      vi.useRealTimers()
      expect(originalReset).toHaveBeenCalledTimes(1)
    })

    it('Pointer.reset falls back to this.options when chart has no userOptions', () => {
      vi.useFakeTimers()
      originalReset.mockClear()
      const ctx = { chart: {}, options: { syncGroup: false } }
      mockHighcharts.Pointer.prototype.reset.call(ctx, false)
      vi.runAllTimers()
      vi.useRealTimers()
      expect(originalReset).toHaveBeenCalledTimes(1)
    })

    it('Point.highlight shows hover, tooltip and crosshair', () => {
      const normalized = { n: 1 }
      const drawCrosshair = vi.fn()
      const point = {
        series: {
          chart: {
            pointer: { normalize: vi.fn(() => normalized) },
            tooltip: { refresh: vi.fn() },
            xAxis: [{ drawCrosshair }],
          },
        },
        onMouseOver: vi.fn(),
      }
      mockHighcharts.Point.prototype.highlight.call(point, { raw: 1 })
      expect(point.series.chart.pointer.normalize).toHaveBeenCalledWith({ raw: 1 })
      expect(point.onMouseOver).toHaveBeenCalled()
      expect(point.series.chart.tooltip.refresh).toHaveBeenCalledWith(point)
      expect(drawCrosshair).toHaveBeenCalledWith(normalized, point)
    })
  })

  describe('syncExtremes', () => {
    const getHandler = () => {
      mount(ChartComponent, { props: { options, syncGroup: 'g' } })
      const last = mockMerge.mock.calls.at(-1)[1]
      return last.xAxis.events.setExtremes
    }

    afterEach(() => {
      mockHighcharts.charts = []
    })

    it('does nothing when the chart ref is missing', () => {
      const handler = getHandler()
      const other = { userOptions: { syncGroup: 'g' }, xAxis: [{ setExtremes: vi.fn() }] }
      mockHighcharts.charts = [other]
      handler({ min: 1, max: 2 })
      expect(other.xAxis[0].setExtremes).not.toHaveBeenCalled()
    })

    it('propagates extremes with the range offset to other charts in the same group', () => {
      const wrapper = mount(ChartComponent, { props: { options, syncGroup: 'g' } })
      const handler = mockMerge.mock.calls.at(-1)[1].xAxis.events.setExtremes
      wrapper.vm.$.setupState.chartRef = { chart: { userOptions: { syncGroup: 'g' } } }
      // reading back returns the reactive proxy, which is what the component compares against
      const self = wrapper.vm.$.setupState.chartRef.chart
      const setExtremes = vi.fn()
      const sibling = {
        userOptions: { syncGroup: 'g' },
        xAxis: [{ setExtremes }],
        series: [{ options: { rangeDifference: 10 } }],
      }
      const otherGroup = {
        userOptions: { syncGroup: 'x' },
        xAxis: [{ setExtremes: vi.fn() }],
        series: [{ options: {} }],
      }
      const noSetExtremes = {
        options: { syncGroup: 'g' },
        xAxis: [{}],
        series: [{ options: {} }],
      }
      mockHighcharts.charts = [self, sibling, otherGroup, null, noSetExtremes]
      handler({ min: 5, max: 15 })
      expect(setExtremes).toHaveBeenCalledWith(15, 25, undefined, false, {
        trigger: 'syncExtremes',
      })
      expect(otherGroup.xAxis[0].setExtremes).not.toHaveBeenCalled()
    })

    it('passes falsy min/max through unchanged', () => {
      const wrapper = mount(ChartComponent, { props: { options, syncGroup: 'g' } })
      const handler = mockMerge.mock.calls.at(-1)[1].xAxis.events.setExtremes
      wrapper.vm.$.setupState.chartRef = { chart: { userOptions: { syncGroup: 'g' } } }
      // reading back returns the reactive proxy, which is what the component compares against
      const self = wrapper.vm.$.setupState.chartRef.chart
      const setExtremes = vi.fn()
      mockHighcharts.charts = [
        self,
        {
          userOptions: { syncGroup: 'g' },
          xAxis: [{ setExtremes }],
          series: [{ options: { rangeDifference: 10 } }],
        },
      ]
      handler({ min: undefined, max: 0 })
      expect(setExtremes).toHaveBeenCalledWith(undefined, 0, undefined, false, {
        trigger: 'syncExtremes',
      })
    })

    it('ignores events triggered by syncExtremes to avoid loops', () => {
      const wrapper = mount(ChartComponent, { props: { options, syncGroup: 'g' } })
      const handler = mockMerge.mock.calls.at(-1)[1].xAxis.events.setExtremes
      wrapper.vm.$.setupState.chartRef = { chart: { userOptions: { syncGroup: 'g' } } }
      // reading back returns the reactive proxy, which is what the component compares against
      const self = wrapper.vm.$.setupState.chartRef.chart
      const setExtremes = vi.fn()
      mockHighcharts.charts = [
        self,
        { userOptions: { syncGroup: 'g' }, xAxis: [{ setExtremes }], series: [{ options: {} }] },
      ]
      handler({ min: 1, max: 2, trigger: 'syncExtremes' })
      expect(setExtremes).not.toHaveBeenCalled()
    })
  })

  describe('exportChart', () => {
    it('exports locally with the given mime type', () => {
      const wrapper = mount(ChartComponent, { props: { options } })
      const exportChartLocal = vi.fn()
      wrapper.vm.$.setupState.chartRef = { chart: { exportChartLocal } }
      wrapper.vm.$.exposed.exportChart('image/png')
      expect(exportChartLocal).toHaveBeenCalledWith({ type: 'image/png' })
    })

    it('does not throw when there is no chart', () => {
      const wrapper = mount(ChartComponent, { props: { options } })
      wrapper.vm.$.setupState.chartRef = null
      expect(() => wrapper.vm.$.exposed.exportChart('image/png')).not.toThrow()
    })
  })
})
