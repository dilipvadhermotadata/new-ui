import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import MiniProgressList from '../mini-progress-list.vue'

describe('MiniProgressList', () => {
  const mountComponent = (rows) => shallowMount(MiniProgressList, { props: { rows } })
  const optionsOf = (rows) => mountComponent(rows).vm.$.setupState.chartOptions

  const TWO = [
    { label: 'Missing', count: 5, color: 'orange' },
    { label: 'Installed', count: 10, color: 'green' },
  ]

  it('builds one category and data point per row', () => {
    const chartOptions = optionsOf(TWO)
    expect(chartOptions.xAxis[0].categories).toEqual(['Missing', 'Installed'])
    expect(chartOptions.series[1].data).toEqual([
      { y: 5, color: 'orange' },
      { y: 10, color: 'green' },
    ])
  })

  // The grey track is a second series drawn under the values with
  // `grouping: false`, so it shares each bar's slot instead of sitting beside it.
  it('draws an inert full-width track series beneath the values', () => {
    const o = optionsOf(TWO)
    expect(o.plotOptions.bar.grouping).toBe(false)
    expect(o.series[0].data).toEqual([15, 15])
    expect(o.series[0].enableMouseTracking).toBe(false)
    expect(o.series[0].zIndex).toBeLessThan(o.series[1].zIndex)
  })

  // Each bar is its share of the whole: the reference measures Missing at
  // 66/74, so the biggest bar stops short of the track end.
  it('scales the axis to the total, not the largest row', () => {
    expect(optionsOf(TWO).yAxis.max).toBe(15)
  })

  // Tick rounding stretched the axis past the total, which left the track
  // stopping short by a different amount on every card.
  it('pins the axis to the total instead of rounding out to a tick', () => {
    const o = optionsOf(TWO)
    expect(o.yAxis.endOnTick).toBe(false)
    expect(o.yAxis.startOnTick).toBe(false)
    expect(o.yAxis.maxPadding).toBe(0)
    expect(o.yAxis.minPadding).toBe(0)
  })

  it('defaults count to 0 when falsy', () => {
    const o = optionsOf([{ label: 'Missing', count: null, color: 'orange' }])
    expect(o.series[1].data).toEqual([{ y: 0, color: 'orange' }])
  })

  // An all-zero breakdown would otherwise give the axis a max of 0 and collapse
  // every bar into a divide-by-zero.
  it('floors the axis max at 1 when every row is zero', () => {
    const o = optionsOf([
      { label: 'Missing', count: 0, color: 'orange' },
      { label: 'Installed', count: 0, color: 'green' },
    ])
    expect(o.yAxis.max).toBe(1)
    expect(o.series[1].data.every((d) => d.y === 0)).toBe(true)
  })

  it('sizes the chart based on the number of rows', () => {
    expect(optionsOf([...TWO, { label: 'Ignored', count: 2, color: 'grey' }]).chart.height).toBe(
      3 * 30 + 10
    )
  })

  it('renders the count on a linked opposite axis so it sits in a fixed column', () => {
    const [, valueAxis] = optionsOf(TWO).xAxis
    expect(valueAxis.linkedTo).toBe(0)
    expect(valueAxis.opposite).toBe(true)
    // The linked axis is handed a tick index, not the category name.
    expect(valueAxis.labels.formatter.call({ pos: 0 })).toContain('5')
    expect(valueAxis.labels.formatter.call({ pos: 1 })).toContain('10')
  })

  // Highcharts right-aligns a left-side axis, so equal-width label boxes are
  // what give every row's dot the same left edge.
  it('gives every category label a fixed-width box so the dots line up', () => {
    const axis = optionsOf(TWO).xAxis[0]
    const widths = ['Missing', 'Installed'].map(
      (value) => /width:(\d+)px/.exec(axis.labels.formatter.call({ value }))?.[1]
    )
    expect(widths[0]).toBe(widths[1])
    expect(Number(widths[0])).toBeGreaterThan(0)
  })

  // Auto-margins are measured from labels Highcharts has already rendered, so a
  // reflow into a narrower card pushed the counts past the card edge.
  it('reserves the same right gutter whatever the counts, so tracks match across cards', () => {
    const single = optionsOf([{ label: 'Missing', count: 1, color: 'orange' }]).chart.marginRight
    expect(optionsOf(TWO).chart.marginRight).toBe(single)
    expect(
      optionsOf([{ label: 'Missing', count: 12345, color: 'orange' }]).chart.marginRight
    ).toBeGreaterThan(single)
  })

  it('centres the count in that gutter', () => {
    const o = optionsOf(TWO)
    expect(o.xAxis[1].labels.align).toBe('center')
    expect(o.xAxis[1].labels.x).toBe(o.chart.marginRight / 2)
  })
})
