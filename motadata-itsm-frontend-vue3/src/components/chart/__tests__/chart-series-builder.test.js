import { describe, it, expect, vi } from 'vitest'

vi.mock('moment-timezone', () => ({}))
vi.mock('@components/chart/helper', () => ({
  WidgetTypeConstants: {
    PIE: 'pie',
    DONUT: 'donut',
    LINE: 'line',
    HEAT_MAP: 'heatmap',
  },
}))

import buildChartSeries from '../chart-series-builder'

describe('buildChartSeries', () => {
  const baseResult = {
    xAxis: { keys: ['Open', 'Closed'] },
    yAxis: {
      datasets: [{ title: 'Series1', values: [10, 20], qualifications: ['q1', 'q2'] }],
    },
  }

  it('is a function', () => {
    expect(typeof buildChartSeries).toBe('function')
  })

  it('returns series and categories for non-pie chart', () => {
    const result = buildChartSeries(baseResult, 'line', {})
    expect(result.categories).toEqual(['Open', 'Closed'])
    expect(result.series).toHaveLength(1)
    expect(result.series[0].name).toBe('Series1')
    expect(result.series[0].data).toHaveLength(2)
    expect(result.series[0].data[0].y).toBe(10)
  })

  it('returns pie-formatted series for PIE chart type', () => {
    const result = buildChartSeries(baseResult, 'pie', {})
    expect(result.categories).toEqual(['Open', 'Closed'])
    expect(result.series[0].data[0].name).toBe('Open')
    expect(result.series[0].data[0].y).toBe(10)
  })

  it('formats a donut like a pie', () => {
    expect(buildChartSeries(baseResult, 'donut', {})).toEqual(
      buildChartSeries(baseResult, 'pie', {})
    )
  })

  it('flattens the matrix into heatmap cells with qualifications in the same order', () => {
    const result = buildChartSeries(
      {
        xAxis: { keys: ['Open', 'Closed'] },
        yAxis: {
          name: 'Priority',
          datasets: [
            { title: 'High', values: [1, 2], qualifications: ['q1', 'q2'] },
            { title: 'Low', values: [3, 4], qualifications: ['q3', 'q4'] },
          ],
        },
      },
      'heatmap',
      { widgetId: 7 }
    )
    expect(result.categories).toEqual(['Open', 'Closed'])
    expect(result.yCategories).toEqual(['High', 'Low'])
    expect(result.series).toHaveLength(1)
    expect(result.series[0].widgetId).toBe(7)
    expect(result.series[0].data).toEqual([
      [0, 0, 1],
      [1, 0, 2],
      [0, 1, 3],
      [1, 1, 4],
    ])
    expect(result.series[0].qualifications).toEqual(['q1', 'q2', 'q3', 'q4'])
  })

  it('attaches widgetId from additionalOptions', () => {
    const result = buildChartSeries(baseResult, 'line', { widgetId: 42 })
    expect(result.series[0].widgetId).toBe(42)
  })

  it('handles historical flag (returns same result structure)', () => {
    const result = buildChartSeries(baseResult, 'line', {}, true)
    expect(result.categories).toBeDefined()
    expect(result.series).toBeDefined()
  })
})
