import { describe, it, expect, vi } from 'vitest'

vi.mock('moment', () => ({
  default: {
    tz: { guess: () => 'UTC' },
    utc: vi.fn(() => ({
      isValid: () => false,
      format: vi.fn(),
    })),
    unix: vi.fn(() => ({
      format: vi.fn(() => '2025-01-01'),
    })),
  },
}))
vi.mock('moment-timezone', () => ({}))
vi.mock('lodash/uniq', () => ({ default: (arr) => [...new Set(arr)] }))
vi.mock('@src/filters/duration', () => ({ default: vi.fn(() => '1h') }))
vi.mock('@src/filters/number-format', () => ({ default: vi.fn((v) => `${v}`) }))
vi.mock('@src/filters/bytes', () => ({
  default: vi.fn(() => '1 KB/s'),
  bytesToSize: vi.fn(() => '1 KB'),
}))
vi.mock('@utils/unit-converter', () => ({
  getAllowedUnit: vi.fn(() => null),
  applyUnit: vi.fn((counter, val) => `${val}`),
}))
vi.mock('@components/chart/build-chart-config', () => ({
  default: vi.fn((config) => config),
}))

import getWidgetChartCommonOptions, { pointPercentage } from '../chart-common-options'

describe('chart-common-options', () => {
  it('is a function', () => {
    expect(typeof getWidgetChartCommonOptions).toBe('function')
  })

  it('returns config object with expected keys', () => {
    const result = getWidgetChartCommonOptions(
      [],
      {},
      { timezone: 'UTC', hasDateTime: false }
    )
    expect(result).toBeDefined()
    expect(result.legend).toBeDefined()
    expect(result.xAxis).toBeDefined()
    expect(result.yAxis).toBeDefined()
    expect(result.tooltip).toBeDefined()
  })

  it('passes series data through', () => {
    const data = [{ name: 'S1', data: [1, 2] }]
    const result = getWidgetChartCommonOptions(data, {}, {})
    expect(result.series).toEqual(data)
  })

  it('uses label properties for axis titles', () => {
    const widgetProps = {
      labelProperty: {
        xAxisTitleEnabled: true,
        xAxisTitle: 'X Title',
        yAxisTitleEnabled: true,
        yAxisTitle: 'Y Title',
      },
    }
    const result = getWidgetChartCommonOptions([], widgetProps, {})
    expect(result.xAxis.title.text).toBe('X Title')
    expect(result.yAxis.title.text).toBe('Y Title')
  })

  it('includes serverSideZoom when enabled with dateTime', () => {
    const result = getWidgetChartCommonOptions(
      [],
      {},
      { serverSideZoom: true, hasDateTime: true }
    )
    expect(result.serverSideZoom).toBe(10000)
  })

  it('does not include serverSideZoom without dateTime', () => {
    const result = getWidgetChartCommonOptions(
      [],
      {},
      { serverSideZoom: true, hasDateTime: false }
    )
    expect(result.serverSideZoom).toBeUndefined()
  })
})

describe('pointPercentage', () => {
  const chartOf = (...ys) => {
    const chart = { series: [] }
    ys.forEach((values) => {
      const series = { visible: true, type: 'line', chart, data: [] }
      series.data = values.map((y, index) => ({ y, index, series }))
      chart.series.push(series)
    })
    return chart
  }

  it('shares a single series point against the whole series', () => {
    const [series] = chartOf([1, 3]).series
    expect(pointPercentage(series.data[1])).toBe(75)
  })

  it('shares a multi-series point against its category across visible series', () => {
    const chart = chartOf([1, 5], [3, 5])
    expect(pointPercentage(chart.series[0].data[0])).toBe(25)
    chart.series[1].visible = false
    expect(pointPercentage(chart.series[0].data[0])).toBeCloseTo(16.67, 1)
  })

  it('uses the slice share for a pie and 0 for an empty total', () => {
    expect(pointPercentage({ series: { type: 'pie' }, percentage: 40 })).toBe(40)
    expect(pointPercentage(chartOf([0, 0]).series[0].data[0])).toBe(0)
  })
})
