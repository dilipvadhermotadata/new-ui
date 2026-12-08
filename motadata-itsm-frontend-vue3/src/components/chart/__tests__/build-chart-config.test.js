import { describe, it, expect, vi } from 'vitest'

vi.mock('moment', () => {
  const m = { tz: { guess: () => 'America/New_York' } }
  return { default: m }
})

vi.mock('moment-timezone', () => ({}))

vi.mock('../default-config', () => ({
  default: {
    chart: { type: 'line' },
    title: { text: null },
  },
}))

vi.mock('@/router', () => ({ getRouter: vi.fn() }))
vi.mock('@/modules', () => ({ default: { getModuleRoute: vi.fn() } }))

import buildChartConfig from '../build-chart-config'

describe('buildChartConfig', () => {
  it('returns an object when called with no arguments', () => {
    const result = buildChartConfig()
    expect(result).toBeDefined()
    expect(typeof result).toBe('object')
  })

  it('includes title in result', () => {
    const result = buildChartConfig({ title: 'My Chart' })
    // title: 'My Chart' from Omit(config) overwrites { text: 'My Chart' } via lodash Merge
    expect(result.title).toBeDefined()
  })

  it('includes subtitle in result', () => {
    const result = buildChartConfig({ subtitle: 'Sub' })
    // subtitle: 'Sub' from Omit(config) overwrites the { text: 'Sub' } from the middle merge
    expect(result.subtitle).toBeDefined()
  })

  it('uses provided timezone', () => {
    const result = buildChartConfig({ timezone: 'UTC' })
    expect(result.time.timezone).toBe('UTC')
  })

  it('guesses timezone when not provided', () => {
    const result = buildChartConfig({})
    expect(result.time.timezone).toBe('America/New_York')
  })

  it('extracts colors from series', () => {
    const result = buildChartConfig({
      series: [{ color: 'red' }, { color: 'blue' }, { name: 'no-color' }],
    })
    expect(result.colors).toEqual(['red', 'blue'])
  })

  it('does not set colors when no series colors', () => {
    const result = buildChartConfig({
      series: [{ name: 'no-color' }],
    })
    // colors should come from DefaultConfig, not from series
    expect(result.colors).toBeUndefined()
  })

  it('applies pointTransformer to series data', () => {
    const transformer = (d) => ({ ...d, transformed: true })
    const result = buildChartConfig({
      series: [{ name: 'S1', data: [{ x: 1 }, { x: 2 }] }],
      pointTransformer: transformer,
    })
    expect(result.series[0].data[0].transformed).toBe(true)
    expect(result.series[0].data[1].transformed).toBe(true)
  })

  it('passes series through when no pointTransformer', () => {
    const series = [{ name: 'S1', data: [1, 2] }]
    const result = buildChartConfig({ series })
    expect(result.series).toEqual(series)
  })

  it('excludes ExcludedConfigs from merge', () => {
    const result = buildChartConfig({
      serverSideZoom: true,
      pointTransformer: (d) => d,
    })
    // serverSideZoom and pointTransformer should be excluded from final merge
    expect(result.serverSideZoom).toBeUndefined()
    expect(result.pointTransformer).toBeUndefined()
  })
})
