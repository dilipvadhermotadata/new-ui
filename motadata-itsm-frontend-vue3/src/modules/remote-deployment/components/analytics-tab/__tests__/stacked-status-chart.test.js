import { describe, it, expect } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import StackedStatusChart from '../stacked-status-chart.vue'

const CATEGORIES = [{ key: 'updates', label: 'Updates' }]
const SERIES = [
  { key: 'success', label: 'Success', color: 'var(--success)', data: [12] },
  { key: 'failed', label: 'Failed', color: 'var(--error)', data: [3] },
  { key: 'other', label: 'Other', color: 'var(--neutral-regular)', data: [0] },
]

const mount = () =>
  shallowMountWithPlugins(StackedStatusChart, {
    props: { categories: CATEGORIES, series: SERIES },
  })

const tooltipHtml = (w, points) =>
  w.vm.$.setupState.chartOptions.tooltip.formatter.call({ x: 'Updates', points })

describe('analytics-tab/stacked-status-chart.vue', () => {
  it('mounts and builds one series per input series', async () => {
    const w = mount()
    await flushPromises()
    expect(w.vm.$.setupState.chartOptions.series.map((s) => s.name)).toEqual([
      'Success',
      'Failed',
      'Other',
    ])
  })

  it('renders a row per series with its value and the category as the title', async () => {
    const w = mount()
    await flushPromises()
    const html = tooltipHtml(w, [
      { series: { name: 'Success' }, y: 12 },
      { series: { name: 'Failed' }, y: 3 },
    ])
    expect(html).toContain('rd-chart-tooltip__title">Updates<')
    expect(html).toContain('>Success</span>')
    expect(html).toContain('rd-chart-tooltip__value">12<')
    expect(html).toContain('rd-chart-tooltip__value">3<')
  })

  it('keeps a zero row for series with no point in the hovered column', async () => {
    const w = mount()
    await flushPromises()
    const html = tooltipHtml(w, [{ series: { name: 'Success' }, y: 12 }])
    expect(html).toContain('>Other</span>')
    expect(html).toContain('rd-chart-tooltip__value">0<')
  })

  it('totals the hovered column', async () => {
    const w = mount()
    await flushPromises()
    const html = tooltipHtml(w, [
      { series: { name: 'Success' }, y: 12 },
      { series: { name: 'Failed' }, y: 3 },
      { series: { name: 'Other' }, y: 1 },
    ])
    expect(html).toContain('rd-chart-tooltip__value">16<')
  })

  it('escapes markup coming from labels', async () => {
    const w = shallowMountWithPlugins(StackedStatusChart, {
      props: {
        categories: CATEGORIES,
        series: [{ key: 'x', label: '<img>', color: 'var(--success)', data: [1] }],
      },
    })
    await flushPromises()
    const html = tooltipHtml(w, [{ series: { name: '<img>' }, y: 1 }])
    expect(html).not.toContain('<img>')
    expect(html).toContain('&lt;img&gt;')
  })
})
