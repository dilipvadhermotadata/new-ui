import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import Wireframe from '../_base-chart-wireframe.vue'

const render = (kind) => mount(Wireframe, { props: { kind } })

describe('FlotoChartWireframe', () => {
  it('renders a donut with a hole and no svg', () => {
    const w = render('donut')
    expect(w.find('.lpc-donut').exists()).toBe(true)
    expect(w.find('.lpc-hole').exists()).toBe(true)
    expect(w.find('svg').exists()).toBe(false)
  })

  it('renders hbar with 4 label stubs, 5 grid lines, 4 bars and 5 axis ticks', () => {
    const w = render('hbar')
    expect(w.findAll('svg path.lpc-grid')).toHaveLength(5)
    const bars = w.findAll('svg rect.lpc-s2')
    expect(bars.map((b) => b.attributes('width'))).toEqual(['82', '46', '64', '27'])
    expect(w.findAll('.justify-around > span')).toHaveLength(4)
    expect(w.findAll('.pl-4 > span')).toHaveLength(5)
    expect(w.find('.pl-4').classes()).toContain('justify-between')
  })

  it('renders line with series path, 6 markers and 6 axis ticks', () => {
    const w = render('line')
    expect(w.find('path.lpc-series').attributes('d')).toBe(
      'M6,38 L23.6,26 L41.2,30 L58.8,16 L76.4,20 L94,12'
    )
    expect(w.findAll('path.lpc-mark')).toHaveLength(6)
    expect(w.findAll('path.lpc-mark-in')).toHaveLength(6)
    expect(w.findAll('.justify-between > span')).toHaveLength(5 + 6)
    expect(w.findAll('svg path.lpc-grid')).toHaveLength(5)
    expect(w.findAll('.pl-4 > span')).toHaveLength(6)
  })

  it('renders stack with 16 segments across 4 columns and 4 axis ticks', () => {
    const w = render('stack')
    const rects = w.findAll('svg rect')
    expect(rects).toHaveLength(16)
    expect(rects[0].classes()).toContain('lpc-s1')
    expect(rects[0].attributes('x')).toBe('8')
    expect(rects[4].attributes('x')).toBe('33')
    expect(w.find('path.lpc-series').exists()).toBe(false)
    expect(w.findAll('.pl-4 > span')).toHaveLength(4)
    expect(w.find('.pl-4 > span').classes()).toContain('flex-1')
  })
})
