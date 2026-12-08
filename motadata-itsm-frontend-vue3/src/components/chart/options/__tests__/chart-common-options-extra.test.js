import { describe, it, expect, vi, beforeEach } from 'vitest'

const { getAllowedUnitMock, applyUnitMock, durationMock, numFormatMock, bytesToSizeMock, bytesPerSecMock } = vi.hoisted(() => ({
  getAllowedUnitMock: vi.fn(),
  applyUnitMock: vi.fn((c, v) => `applied(${v})`),
  durationMock: vi.fn(() => 'duration-str'),
  numFormatMock: vi.fn((v) => `num(${v})`),
  bytesToSizeMock: vi.fn(() => '1 KB'),
  bytesPerSecMock: vi.fn(() => '1 KBps'),
}))

vi.mock('moment', () => {
  const mockInstance = {
    isValid: vi.fn(() => true),
    tz: vi.fn(function () { return this }),
    format: vi.fn(() => '2025-01-01 12:00:00'),
  }
  return {
    default: {
      utc: vi.fn(() => mockInstance),
      unix: vi.fn(() => ({ format: vi.fn(() => '2025-01-01 12:00:00') })),
    },
  }
})

vi.mock('moment-timezone', () => ({}))
vi.mock('lodash/uniq', () => ({ default: (arr) => [...new Set(arr)] }))
vi.mock('@src/filters/duration', () => ({ default: durationMock }))
vi.mock('@src/filters/number-format', () => ({ default: numFormatMock }))
vi.mock('@src/filters/bytes', () => ({
  default: bytesPerSecMock,
  bytesToSize: bytesToSizeMock,
}))
vi.mock('@utils/unit-converter', () => ({
  getAllowedUnit: getAllowedUnitMock,
  applyUnit: applyUnitMock,
}))
vi.mock('@components/chart/build-chart-config', () => ({
  default: vi.fn((config) => config),
}))

import getWidgetChartCommonOptions from '../chart-common-options'

describe('chart-common-options — formatter branches', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('attaches a percent yAxis formatter when all series share "percent" unit', () => {
    getAllowedUnitMock.mockReturnValue('percent')
    const cfg = getWidgetChartCommonOptions([{ counter: 'cpu' }], {}, {})
    expect(typeof cfg.yAxis.labels.formatter).toBe('function')
    expect(cfg.yAxis.labels.formatter.call({ value: 42 })).toBe('42%')
  })

  it('attaches a duration yAxis formatter when all series share "ms" unit', () => {
    getAllowedUnitMock.mockReturnValue('ms')
    const cfg = getWidgetChartCommonOptions([{ counter: 'lat' }], {}, {})
    expect(typeof cfg.yAxis.labels.formatter).toBe('function')
    const out = cfg.yAxis.labels.formatter.call({ value: 1000 })
    expect(out).toContain('duration-str')
  })

  it('duration formatter prefixes negative values with -', () => {
    getAllowedUnitMock.mockReturnValue('ms')
    const cfg = getWidgetChartCommonOptions([{ counter: 'lat' }], {}, {})
    const out = cfg.yAxis.labels.formatter.call({ value: -1 })
    expect(out.startsWith('-')).toBe(true)
  })

  it('attaches a bytes yAxis formatter when unit is "bytes"', () => {
    getAllowedUnitMock.mockReturnValue('bytes')
    const cfg = getWidgetChartCommonOptions([{ counter: 'mem' }], {}, {})
    expect(cfg.yAxis.labels.formatter.call({ value: 1024 })).toBe('1 KB')
    expect(bytesToSizeMock).toHaveBeenCalled()
  })

  it('attaches a bps yAxis formatter when unit is "bps"', () => {
    getAllowedUnitMock.mockReturnValue('bps')
    const cfg = getWidgetChartCommonOptions([{ counter: 'net' }], {}, {})
    expect(cfg.yAxis.labels.formatter.call({ value: 1024 })).toBe('1 KBps')
    expect(bytesPerSecMock).toHaveBeenCalled()
  })

  it('bytes/bps formatter returns 0 short-circuit for zero', () => {
    getAllowedUnitMock.mockReturnValue('bytes')
    const cfg = getWidgetChartCommonOptions([{ counter: 'mem' }], {}, {})
    expect(cfg.yAxis.labels.formatter.call({ value: 0 })).toBe(0)
  })

  it('no yAxis formatter when units differ across series', () => {
    getAllowedUnitMock
      .mockReturnValueOnce('percent')
      .mockReturnValueOnce('bytes')
    const cfg = getWidgetChartCommonOptions(
      [{ counter: 'a' }, { counter: 'b' }],
      {},
      {}
    )
    expect(cfg.yAxis.labels.formatter).toBeUndefined()
  })

  it('no yAxis formatter when any unit is null (unknown unit)', () => {
    getAllowedUnitMock.mockReturnValue(null)
    const cfg = getWidgetChartCommonOptions([{ counter: 'x' }], {}, {})
    expect(cfg.yAxis.labels.formatter).toBeUndefined()
  })

  it('omits tooltip formatter when omitTooltipFormatter=true', () => {
    getAllowedUnitMock.mockReturnValue(null)
    const cfg = getWidgetChartCommonOptions([], {}, { omitTooltipFormatter: true })
    expect(cfg.tooltip.formatter).toBeUndefined()
  })

  it('attaches tooltip formatter by default; formatter renders rows from points[]', () => {
    getAllowedUnitMock.mockReturnValue(null)
    const cfg = getWidgetChartCommonOptions([], {}, { hasDateTime: false })
    expect(typeof cfg.tooltip.formatter).toBe('function')
    const result = cfg.tooltip.formatter.call({
      x: 1700000000000,
      point: { category: 'CategoryX', name: 'NameX' },
      points: [
        {
          y: 5,
          series: { name: 'SeriesA', userOptions: { counter: null }, type: 'column' },
          point: { series: { type: 'column' } },
        },
      ],
    })
    expect(typeof result).toBe('string')
    expect(result).toContain('SeriesA')
  })

  it('tooltip formatter handles sankey isNode case', () => {
    getAllowedUnitMock.mockReturnValue(null)
    const cfg = getWidgetChartCommonOptions([], {}, {})
    const result = cfg.tooltip.formatter.call({
      x: 1700000000000,
      point: { category: 'Cat', name: 'N' },
      points: [
        {
          y: 0,
          series: { name: 'S', userOptions: { counter: null }, type: 'sankey' },
          point: { series: { type: 'sankey' }, isNode: true, sum: 99 },
        },
      ],
    })
    expect(result).toContain('S')
  })

  it('tooltip formatter handles from/to range rows', () => {
    getAllowedUnitMock.mockReturnValue(null)
    const cfg = getWidgetChartCommonOptions([], {}, {})
    const result = cfg.tooltip.formatter.call({
      x: 1700000000000,
      point: { name: 'PointName' },
      points: [
        {
          y: 0,
          series: { name: 'S', userOptions: { counter: null }, type: 'sankey' },
          point: { series: { type: 'sankey' }, from: 'A', to: 'B', weight: 5 },
        },
      ],
    })
    expect(result).toContain('A - B')
  })

  it('renders xAxis title when xAxisTitleEnabled', () => {
    getAllowedUnitMock.mockReturnValue(null)
    const cfg = getWidgetChartCommonOptions([], { labelProperty: { xAxisTitleEnabled: true, xAxisTitle: 'My X' } }, {})
    expect(cfg.xAxis.title.text).toBe('My X')
  })

  it('ellipsisEnabled adds nowrap+textOverflow to axis label styles', () => {
    getAllowedUnitMock.mockReturnValue(null)
    const cfg = getWidgetChartCommonOptions([], { labelProperty: { ellipsisEnabled: true } }, {})
    expect(cfg.xAxis.labels.style.whiteSpace).toBe('nowrap')
    expect(cfg.yAxis.labels.style.textOverflow).toBe('ellipsis')
  })

  it('plotOptions are forwarded from options', () => {
    getAllowedUnitMock.mockReturnValue(null)
    const cfg = getWidgetChartCommonOptions([], {}, { plotOptions: { line: { animation: false } } })
    expect(cfg.plotOptions.line.animation).toBe(false)
  })
})
