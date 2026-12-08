import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import ChartLoader from '../chart-loader.vue'

describe('ChartLoader', () => {
  const originalMatchMedia = window.matchMedia

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    window.matchMedia = originalMatchMedia
  })

  it('renders the chart parts and the first caption', () => {
    const wrapper = mount(ChartLoader)
    expect(wrapper.attributes('role')).toBe('status')
    expect(wrapper.attributes('aria-label')).toBe('chart_loader_stacking_columns')
    expect(wrapper.findAll('rect.mb')).toHaveLength(5)
    expect(wrapper.findAll('circle.mdot')).toHaveLength(5)
    expect(wrapper.findAll('circle.mseg')).toHaveLength(5)
    expect(wrapper.findAll('circle.msc-dot')).toHaveLength(8)
    expect(wrapper.findAll('rect.mbk-b')).toHaveLength(11)
    expect(wrapper.classes('still')).toBe(false)
    wrapper.unmount()
  })

  it('applies the size as the svg max width', () => {
    const wrapper = mount(ChartLoader, { props: { size: 96 } })
    expect(wrapper.find('svg').attributes('style')).toContain('max-width: 96px')
    wrapper.unmount()
  })

  it('advances through the phases and wraps around', async () => {
    const wrapper = mount(ChartLoader)
    await vi.advanceTimersByTimeAsync(2000)
    expect(wrapper.attributes('aria-label')).toBe('chart_loader_tracing_trend')
    expect(wrapper.find('.mt').classes('on')).toBe(true)
    expect(wrapper.find('.mb').classes('down')).toBe(true)

    await vi.advanceTimersByTimeAsync(2000)
    expect(wrapper.attributes('aria-label')).toBe('chart_loader_slicing_donut')
    expect(wrapper.find('.mring').classes('on')).toBe(true)
    expect(wrapper.find('.mbase').classes('off')).toBe(true)

    await vi.advanceTimersByTimeAsync(2000)
    expect(wrapper.find('.msc').classes('on')).toBe(true)
    await vi.advanceTimersByTimeAsync(2000)
    expect(wrapper.find('.mbk').classes('on')).toBe(true)
    expect(wrapper.find('.msc').classes('leaving')).toBe(true)

    await vi.advanceTimersByTimeAsync(600)
    expect(wrapper.find('.msc').classes('leaving')).toBe(false)

    await vi.advanceTimersByTimeAsync(1400)
    expect(wrapper.attributes('aria-label')).toBe('chart_loader_stacking_columns')
    wrapper.unmount()
  })

  it('stops ticking after unmount', async () => {
    const wrapper = mount(ChartLoader)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stays still without animating when reduced motion is preferred', async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true })
    const wrapper = mount(ChartLoader)
    expect(wrapper.classes('still')).toBe(true)
    await vi.advanceTimersByTimeAsync(5000)
    expect(wrapper.attributes('aria-label')).toBe('chart_loader_stacking_columns')
    wrapper.unmount()
  })
})
