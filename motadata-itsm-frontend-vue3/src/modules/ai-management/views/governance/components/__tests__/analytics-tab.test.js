import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/modules/ai-management/ai-management-api.js', () => ({
  getAiDashboardDataApi: vi.fn(() => Promise.resolve({ kpis: [], widgets: [] })),
}))
vi.mock('@/components/chart/chart-series-builder', () => ({
  default: vi.fn((data, type) => ({ series: [{ data }], categories: ['c'], type })),
}))

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import { getAiDashboardDataApi } from '@/modules/ai-management/ai-management-api.js'
import AnalyticsTab from '../analytics-tab.vue'

const slotStub = (name, slots = []) => ({
  name,
  props: ['loading', 'value', 'options', 'data', 'x', 'y', 'w', 'h', 'i'],
  emits: ['change', 'close', 'update:modelValue', 'click'],
  template: `<div>${slots.map((s) => `<slot name="${s}" />`).join('')}<slot /></div>`,
})

const global = {
  stubs: {
    FlotoPageHeader: slotStub('FlotoPageHeader', ['after-title', 'additional-rows']),
    MTooltip: slotStub('MTooltip', ['trigger']),
    MButton: slotStub('MButton'),
    FlotoExpand: slotStub('FlotoExpand'),
    LocationTimePicker: slotStub('LocationTimePicker'),
    GridLayout: slotStub('GridLayout'),
    GridItem: slotStub('GridItem'),
    FlotoContentLoader: slotStub('FlotoContentLoader'),
    KpiView: slotStub('KpiView'),
    ChartOptions: {
      name: 'ChartOptions',
      props: ['data', 'widgetType', 'widget', 'categories', 'vertical'],
      template: '<div class="chart-options"><slot :options="{ marker: 1 }" /></div>',
    },
    Chart: { name: 'Chart', props: ['options'], template: '<i class="chart" />' },
  },
}

const payload = {
  kpis: Array.from({ length: 7 }, (_, i) => ({ id: i, name: `kpi${i}`, value: 1000 * i })),
  widgets: [
    { id: 1, name: 'Line', visualizationType: 'line', chartData: { a: 1 } },
    {
      id: 2,
      name: 'Bar',
      visualizationType: 'bar',
      chartData: { a: 2 },
      widgetProperties: { chartOptions: { tooltip: { shared: true } } },
    },
    { id: 3, name: 'Other', visualizationType: 'pie' },
  ],
}

describe('views/governance/components/analytics-tab.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(AnalyticsTab)
    expect(w.exists()).toBe(true)
  })

  it('loads analytics on mount and renders kpis and widgets in the grid', async () => {
    getAiDashboardDataApi.mockResolvedValueOnce(payload)
    const w = mountWithPlugins(AnalyticsTab, { global })
    await flushPromises()
    expect(getAiDashboardDataApi).toHaveBeenCalledWith(
      expect.objectContaining({ timeType: 'today' })
    )
    expect(w.findAllComponents({ name: 'KpiView' })).toHaveLength(7)
    expect(w.findAllComponents({ name: 'ChartOptions' })).toHaveLength(2)
    expect(w.findAllComponents({ name: 'Chart' })).toHaveLength(2)
    expect(w.text()).toContain('Line')
    const layout = w.vm.$.setupState.gridLayout
    expect(layout.find((l) => l.i === 'kpi-6')).toMatchObject({ x: 0, y: 1 })
    expect(layout.find((l) => l.i === 'widget-1').y).toBe(2)
    expect(layout.find((l) => l.i === 'widget-3').chartData).toBeNull()
    expect(w.findAllComponents({ name: 'KpiView' })[3].props('value')).toBeDefined()
  })

  it('tooltip formatter builds label with category, name or empty', async () => {
    getAiDashboardDataApi.mockResolvedValueOnce(payload)
    const w = mountWithPlugins(AnalyticsTab, { global })
    await flushPromises()
    const widget = w.vm.$.setupState.gridLayout.find((l) => l.i === 'widget-2')
    const tooltip = widget.widgetProperties.chartOptions.tooltip
    expect(tooltip.shared).toBe(true)
    expect(
      tooltip.formatter.call({ point: { category: 'Mon' }, series: { name: 'S' }, y: 4 })
    ).toBe('S <b>Mon : 4</b><br />')
    expect(tooltip.formatter.call({ point: { name: 'N' }, series: { name: 'S' }, y: 1 })).toBe(
      'S <b>N : 1</b><br />'
    )
    expect(tooltip.formatter.call({ series: { name: 'S' }, y: 9 })).toBe('S <b>9</b><br />')
  })

  it('shows placeholder layout while loading with no data', async () => {
    let resolve
    getAiDashboardDataApi.mockReturnValueOnce(new Promise((r) => (resolve = r)))
    const w = mountWithPlugins(AnalyticsTab, { global })
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.gridLayout).toHaveLength(8)
    resolve({ kpis: [], widgets: [] })
    await flushPromises()
    expect(w.vm.$.setupState.gridLayout).toHaveLength(0)
  })

  it('swallows API errors and stops loading', async () => {
    getAiDashboardDataApi.mockRejectedValueOnce(new Error('x'))
    const w = mountWithPlugins(AnalyticsTab, { global })
    await flushPromises()
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  it('toggles filter, applies a new filter and refreshes', async () => {
    const w = mountWithPlugins(AnalyticsTab, { global })
    await flushPromises()
    expect(w.findComponent({ name: 'LocationTimePicker' }).exists()).toBe(false)
    const buttons = w.findAllComponents({ name: 'MButton' })
    await buttons[0].vm.$emit('click')
    await w.vm.$nextTick()
    const picker = w.findComponent({ name: 'LocationTimePicker' })
    expect(picker.exists()).toBe(true)

    const newFilter = { timeType: 'week', startDate: 1, endDate: 2 }
    picker.vm.$emit('change', newFilter)
    await flushPromises()
    expect(getAiDashboardDataApi).toHaveBeenLastCalledWith(newFilter)

    const key = w.vm.$.setupState.layoutRefreshCount
    await buttons[1].vm.$emit('click')
    await flushPromises()
    expect(w.vm.$.setupState.layoutRefreshCount).toBe(key + 1)
    expect(getAiDashboardDataApi).toHaveBeenCalledTimes(3)

    w.findComponent({ name: 'LocationTimePicker' }).vm.$emit('close')
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'LocationTimePicker' }).exists()).toBe(false)
  })
})
