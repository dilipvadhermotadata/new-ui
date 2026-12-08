import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'

// Mock ResizeObserver
const mockObserve = vi.fn()
const mockDisconnect = vi.fn()
globalThis.ResizeObserver = vi.fn(function () {
  return {
    observe: mockObserve,
    disconnect: mockDisconnect,
    unobserve: vi.fn(),
  }
})

import HighchartComponent from '../highchart.vue'

const mockChart = {
  redraw: vi.fn(),
  reflow: vi.fn(),
  destroy: vi.fn(),
}

const mockHighcharts = {
  chart: vi.fn(() => mockChart),
  stockChart: vi.fn(() => mockChart),
}

const defaultProps = {
  highcharts: mockHighcharts,
  options: { chart: { type: 'bar' }, series: [{ data: [1, 2, 3] }] },
}

enableAutoUnmount(afterEach)

describe('HighchartComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(HighchartComponent, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders a div with class h-full', () => {
    const wrapper = mount(HighchartComponent, { props: defaultProps })
    expect(wrapper.find('.h-full').exists()).toBe(true)
  })

  it('calls highcharts constructor on mount', () => {
    mount(HighchartComponent, { props: defaultProps })
    expect(mockHighcharts.chart).toHaveBeenCalled()
  })

  it('uses constructorType prop to select constructor', () => {
    mount(HighchartComponent, {
      props: { ...defaultProps, constructorType: 'stockChart' },
    })
    expect(mockHighcharts.stockChart).toHaveBeenCalled()
  })

  it('defaults constructorType to chart', () => {
    const wrapper = mount(HighchartComponent, { props: defaultProps })
    expect(wrapper.props('constructorType')).toBe('chart')
  })

  it('passes callback to constructor when provided', () => {
    const cb = vi.fn()
    mount(HighchartComponent, {
      props: { ...defaultProps, callback: cb },
    })
    expect(mockHighcharts.chart).toHaveBeenCalledWith(expect.anything(), defaultProps.options, cb)
  })

  it('passes null callback when none provided', () => {
    mount(HighchartComponent, { props: defaultProps })
    expect(mockHighcharts.chart).toHaveBeenCalledWith(expect.anything(), defaultProps.options, null)
  })

  it('sets up ResizeObserver on mount', () => {
    mount(HighchartComponent, { props: defaultProps })
    expect(mockObserve).toHaveBeenCalled()
  })

  it('destroys chart on unmount', () => {
    const wrapper = mount(HighchartComponent, { props: defaultProps })
    wrapper.unmount()
    expect(mockChart.destroy).toHaveBeenCalled()
  })

  it('disconnects ResizeObserver on unmount', () => {
    const wrapper = mount(HighchartComponent, { props: defaultProps })
    wrapper.unmount()
    expect(mockDisconnect).toHaveBeenCalled()
  })

  it('warns when options not passed', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mount(HighchartComponent, {
      props: { highcharts: mockHighcharts, options: null },
    })
    expect(warnSpy).toHaveBeenCalledWith('The "options" parameter was not passed.')
    warnSpy.mockRestore()
  })

  it('warns when constructorType is incorrect', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mount(HighchartComponent, {
      props: {
        highcharts: mockHighcharts,
        options: { chart: { type: 'bar' } },
        constructorType: 'nonExistent',
      },
    })
    expect(warnSpy).toHaveBeenCalled()
    warnSpy.mockRestore()
  })

  it('updateArgs defaults to [true, true]', () => {
    const wrapper = mount(HighchartComponent, { props: defaultProps })
    expect(wrapper.props('updateArgs')).toEqual([true, true])
  })

  it('redraws the chart when options change', async () => {
    const wrapper = mount(HighchartComponent, { props: defaultProps })
    await wrapper.setProps({ options: { chart: { type: 'line' } } })
    expect(mockChart.redraw).toHaveBeenCalledTimes(1)
  })

  it('does not throw when options change without a chart instance', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(HighchartComponent, {
      props: { ...defaultProps, constructorType: 'nonExistent' },
    })
    await wrapper.setProps({ options: { chart: { type: 'line' } } })
    expect(mockChart.redraw).not.toHaveBeenCalled()
    warnSpy.mockRestore()
  })

  describe('resize and fullscreen handling', () => {
    const getResizeCallback = () => globalThis.ResizeObserver.mock.calls.at(-1)[0]

    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('reflows once after a debounce when the size changes', () => {
      mount(HighchartComponent, { props: defaultProps })
      const cb = getResizeCallback()
      cb([{ contentRect: { width: 100, height: 50 } }])
      expect(mockChart.reflow).not.toHaveBeenCalled()
      vi.advanceTimersByTime(100)
      expect(mockChart.reflow).toHaveBeenCalledTimes(1)
    })

    it('ignores resize notifications with an unchanged size', () => {
      mount(HighchartComponent, { props: defaultProps })
      const cb = getResizeCallback()
      cb([{ contentRect: { width: 100, height: 50 } }])
      vi.advanceTimersByTime(100)
      mockChart.reflow.mockClear()
      cb([{ contentRect: { width: 100, height: 50 } }])
      vi.advanceTimersByTime(100)
      expect(mockChart.reflow).not.toHaveBeenCalled()
      cb([{ contentRect: { width: 120, height: 50 } }])
      vi.advanceTimersByTime(100)
      expect(mockChart.reflow).toHaveBeenCalledTimes(1)
    })

    it('reflows 250ms after a fullscreenchange event', () => {
      mount(HighchartComponent, { props: defaultProps })
      document.dispatchEvent(new Event('fullscreenchange'))
      vi.advanceTimersByTime(249)
      expect(mockChart.reflow).not.toHaveBeenCalled()
      vi.advanceTimersByTime(1)
      expect(mockChart.reflow).toHaveBeenCalledTimes(1)
    })

    it('does not schedule a reflow on fullscreenchange without a chart', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      mount(HighchartComponent, {
        props: { ...defaultProps, constructorType: 'nonExistent' },
      })
      document.dispatchEvent(new Event('fullscreenchange'))
      vi.advanceTimersByTime(300)
      expect(mockChart.reflow).not.toHaveBeenCalled()
      warnSpy.mockRestore()
    })

    it('stops listening for fullscreenchange after unmount', () => {
      const wrapper = mount(HighchartComponent, { props: defaultProps })
      wrapper.unmount()
      mockChart.reflow.mockClear()
      document.dispatchEvent(new Event('fullscreenchange'))
      vi.advanceTimersByTime(300)
      expect(mockChart.reflow).not.toHaveBeenCalled()
    })
  })
})
