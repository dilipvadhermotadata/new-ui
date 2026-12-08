import { describe, it, expect, vi } from 'vitest'

vi.mock('color', () => ({
  default: (c) => ({
    alpha: () => ({ toString: () => `${c}-alpha` }),
  }),
}))

vi.mock('../chart-events', () => ({
  handleLoadEvent: vi.fn(),
  renderLegendElements: vi.fn(),
  handleRenderEvent: vi.fn(),
}))

vi.mock('@/router', () => ({ getRouter: vi.fn() }))
vi.mock('@/modules', () => ({ default: { getModuleRoute: vi.fn() } }))

import DefaultConfig from '../default-config.js'

describe('default-config', () => {
  it('exports a config object', () => {
    expect(DefaultConfig).toBeDefined()
    expect(typeof DefaultConfig).toBe('object')
  })

  it('has chart type set to line', () => {
    expect(DefaultConfig.chart.type).toBe('line')
  })

  it('has title text null', () => {
    expect(DefaultConfig.title.text).toBeNull()
  })

  it('has boost config', () => {
    expect(DefaultConfig.boost).toBeDefined()
    expect(DefaultConfig.boost.useGPUTranslations).toBe(true)
    expect(DefaultConfig.boost.seriesThreshold).toBeUndefined()
  })

  it('has default colors array', () => {
    expect(Array.isArray(DefaultConfig.colors)).toBe(true)
    expect(DefaultConfig.colors.length).toBe(7)
    expect(DefaultConfig.colors[0]).toBe('var(--chart-vivid-teal)')
  })

  it('has credits disabled', () => {
    expect(DefaultConfig.credits.enabled).toBe(false)
  })

  it('has exporting disabled', () => {
    expect(DefaultConfig.exporting.enabled).toBe(false)
  })

  it('has chart events defined', () => {
    expect(DefaultConfig.chart.events).toBeDefined()
    expect(typeof DefaultConfig.chart.events.load).toBe('function')
    expect(typeof DefaultConfig.chart.events.redraw).toBe('function')
    expect(typeof DefaultConfig.chart.events.render).toBe('function')
  })

  it('has noData lang text', () => {
    expect(DefaultConfig.lang.noData).toBe('No data found')
  })

  it('has plotOptions with series config', () => {
    expect(DefaultConfig.plotOptions.series).toBeDefined()
    expect(DefaultConfig.plotOptions.series.animation).toEqual({ duration: 800 })
    expect(DefaultConfig.plotOptions.series.maxPointWidth).toBe(50)
  })
})
