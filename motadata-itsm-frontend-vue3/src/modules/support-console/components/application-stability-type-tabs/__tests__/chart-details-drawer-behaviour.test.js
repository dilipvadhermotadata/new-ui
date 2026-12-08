import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises } from '@vue/test-utils'

const { api } = vi.hoisted(() => ({ api: { chart: null } }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))
vi.mock('../../../api/application-stability-monitoring', () => ({
  getApplicationStabilityMonitoringChartApi: (...a) => api.chart(...a),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { slotStub } from '@tests/helpers/slot-stub'
import ChartDetailsDrawer from '../chart-details-drawer.vue'

const wrappers = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

const ChartOptions = defineComponent({
  name: 'ChartOptions',
  props: ['data'],
  setup:
    (p, { slots }) =>
    () =>
      h('div', { class: 'opts' }, [
        slots.default?.({ options: { series: p.data } }),
        slots.default?.({ options: { series: [] } }),
      ]),
})
const Chart = defineComponent({
  name: 'Chart',
  props: ['options'],
  setup: (p) => () => h('div', { class: 'chart' }, JSON.stringify(p.options.yAxis.labels.format)),
})

function mountIt(chartDetails) {
  const w = mountWithPlugins(ChartDetailsDrawer, {
    props: { chartDetails },
    global: {
      stubs: {
        MModal: slotStub('MModal'),
        ChartOptions,
        Chart,
        ChartTimeFilter: defineComponent({
          name: 'ChartTimeFilter',
          props: ['modelValue'],
          emits: ['change', 'close'],
          setup: () => () => h('div', { class: 'time-filter' }),
        }),
        FlotoExpand: { template: '<div><slot /></div>' },
      },
    },
  })
  wrappers.push(w)
  return w
}
const series = (w) => w.vm.$.setupState.data.series[0]

describe('ChartDetailsDrawer series building', () => {
  beforeEach(() => {
    api.chart = vi.fn().mockResolvedValue({ objectList: [] })
  })

  it('does not fetch until the details change, then opens the modal with the data', async () => {
    const w = mountIt(undefined)
    expect(api.chart).not.toHaveBeenCalled()
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    api.chart.mockResolvedValue({
      objectList: [{ createdTime: 1, serverProperties: { userCpuPercentage: 42 } }],
    })
    await w.setProps({
      chartDetails: { systemMonitoringType: 'serviceops', field: 'userCpuPercentage' },
    })
    await flushPromises()
    expect(w.vm.$.setupState.isDrawerOpen).toBe(true)
    expect(series(w)).toEqual({ type: 'area', name: 'userCpuPercentage', data: [[1, 42]] })
  })

  it('requests the current date filter for the chosen monitoring type', async () => {
    const w = mountIt(undefined)
    await w.setProps({ chartDetails: { systemMonitoringType: 'serviceops', field: 'diskIO' } })
    await flushPromises()
    expect(api.chart).toHaveBeenCalledWith(
      'serviceops',
      expect.objectContaining({ timeType: 'today' })
    )
  })

  it('charts memory metrics in megabytes rounded to two decimals', async () => {
    api.chart.mockResolvedValue({
      objectList: [
        { createdTime: 1, serverProperties: { freeMemory: 1234567 } },
        { createdTime: 2, serverProperties: { freeMemory: 2000000 } },
      ],
    })
    const w = mountIt(undefined)
    await w.setProps({
      chartDetails: { systemMonitoringType: 'serviceops', field: 'freeMemory', isMemory: true },
    })
    await flushPromises()
    expect(series(w).data).toEqual([
      [1, 1.23],
      [2, 2],
    ])
  })

  it.each(['memoryPercentage', 'cpuPercentage'])(
    'charts a single service %s by name, with undefined when the service is missing',
    async (field) => {
      api.chart.mockResolvedValue({
        objectList: [
          {
            createdTime: 1,
            services: [
              { name: 'api', [field]: 30 },
              { name: 'db', [field]: 5 },
            ],
          },
          { createdTime: 2, services: [{ name: 'db', [field]: 6 }] },
        ],
      })
      const w = mountIt(undefined)
      await w.setProps({
        chartDetails: { systemMonitoringType: 'serviceops', field, serviceType: 'api' },
      })
      await flushPromises()
      expect(series(w).data).toEqual([
        [1, 30],
        [2, undefined],
      ])
    }
  )

  it('treats a service metric without a service name as a server property', async () => {
    api.chart.mockResolvedValue({
      objectList: [{ createdTime: 1, serverProperties: { cpuPercentage: 8 } }],
    })
    const w = mountIt(undefined)
    await w.setProps({
      chartDetails: { systemMonitoringType: 'serviceops', field: 'cpuPercentage' },
    })
    await flushPromises()
    expect(series(w).data).toEqual([[1, 8]])
  })

  it('produces an empty series for non-serviceops monitoring types', async () => {
    api.chart.mockResolvedValue({ objectList: [{ createdTime: 1 }] })
    const w = mountIt(undefined)
    await w.setProps({ chartDetails: { systemMonitoringType: 'nsq', field: 'depth' } })
    await flushPromises()
    expect(series(w).data).toEqual([])
  })

  it('uses MB axis labels for memory charts and percent otherwise', async () => {
    api.chart.mockResolvedValue({ objectList: [{ createdTime: 1, serverProperties: { a: 1 } }] })
    const memory = mountIt(undefined)
    await memory.setProps({
      chartDetails: { systemMonitoringType: 'serviceops', field: 'a', isMemory: true },
    })
    await flushPromises()
    expect(memory.find('.chart').text()).toContain('{value} mb')
    const pct = mountIt(undefined)
    await pct.setProps({ chartDetails: { systemMonitoringType: 'serviceops', field: 'a' } })
    await flushPromises()
    expect(pct.find('.chart').text()).toContain('{value} %')
  })

  it('shows the building placeholder while the chart has no series', async () => {
    api.chart.mockResolvedValue({ objectList: [] })
    const w = mountIt(undefined)
    await w.setProps({ chartDetails: { systemMonitoringType: 'serviceops', field: 'a' } })
    await flushPromises()
    expect(w.text()).toContain('Building Chart...')
  })

  it('shows the active date range in the header', () => {
    const w = mountIt(undefined)
    const { startDate, endDate } = w.vm.$.setupState.dataFilter
    expect(w.find('small').text()).toBe(`dt(${startDate}) - dt(${endDate})`)
  })

  it('toggles the time filter and refetches after a new range is applied', async () => {
    api.chart.mockResolvedValue({ objectList: [] })
    const w = mountIt({ systemMonitoringType: 'serviceops', field: 'a' })
    await w.find('[data-slot="default"] .stub-MButton').trigger('click')
    expect(w.vm.$.setupState.showTimeFilter).toBe(true)
    const filter = w.findComponent({ name: 'ChartTimeFilter' })
    filter.vm.$emit('change', { timeType: 'custom', startDate: 5, endDate: 6 })
    await flushPromises()
    expect(api.chart).toHaveBeenCalledWith('serviceops', {
      timeType: 'custom',
      startDate: 5,
      endDate: 6,
    })
    filter.vm.$emit('close')
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.showTimeFilter).toBe(false)
  })

  it('closes the modal from Done and from the modal hide event', async () => {
    const w = mountIt(undefined)
    w.vm.$.setupState.isDrawerOpen = true
    await w.find('#done-btn').trigger('click')
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    w.vm.$.setupState.isDrawerOpen = true
    w.findComponent({ name: 'MModal' }).vm.$emit('hide')
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
  })
})
