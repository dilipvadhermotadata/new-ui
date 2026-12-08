import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises, mount as fullMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((v) => `dt-${v}`) }))
vi.mock('@components/chart/chart.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/chart/options/chart-options.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../chart-time-filter.vue', () => ({ default: { template: '<div />' } }))

vi.mock('moment', () => ({
  default: () => ({
    startOf: () => ({ unix: () => 1700000000 }),
    endOf: () => ({ unix: () => 1700086400 }),
  }),
}))

const mockChartApi = vi.fn()
vi.mock('../../../api/application-stability-monitoring', () => ({
  getApplicationStabilityMonitoringChartApi: (...args) => mockChartApi(...args),
}))

import ChartDetailsDrawer from '../chart-details-drawer.vue'

const stubs = {
  MModal: { props: ['open'], template: '<div class="m-modal"><slot /><slot name="title" /><slot name="trigger" /><slot name="footer" /></div>' },
  MButton: { template: '<button><slot /></button>' },
  MIcon: { template: '<i />' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MLoader: { template: '<div />' },
  FlotoExpand: { template: '<div><slot /></div>' },
}

describe('ChartDetailsDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockChartApi.mockResolvedValue({ objectList: [{ createdTime: 1, serverProperties: { freeMemory: 1000000 } }] })
  })

  const mount = (chartDetails = { systemMonitoringType: 'serviceops', field: 'freeMemory', isMemory: true }) =>
    fullMount(ChartDetailsDrawer, { props: { chartDetails }, global: { stubs }, attachTo: document.body })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('triggers watcher and fetchData via setProps', async () => {
    const w = mount()
    await flushPromises()
    await w.setProps({ chartDetails: { systemMonitoringType: 'serviceops', field: 'freeMemory', isMemory: true } })
    await flushPromises()
    expect(mockChartApi).toHaveBeenCalled()
  })

  it('triggers fetchData for non-memory', async () => {
    mockChartApi.mockResolvedValueOnce({ objectList: [{ createdTime: 1, serverProperties: { userCpuPercentage: 50 } }] })
    const w = mount()
    await flushPromises()
    await w.setProps({ chartDetails: { systemMonitoringType: 'serviceops', field: 'userCpuPercentage', isMemory: false } })
    await flushPromises()
    expect(mockChartApi).toHaveBeenCalled()
  })

  it('triggers fetchData with serviceType', async () => {
    mockChartApi.mockResolvedValueOnce({
      objectList: [{ createdTime: 1, services: [{ name: 'svc', memoryPercentage: 60 }] }],
    })
    const w = mount()
    await flushPromises()
    await w.setProps({ chartDetails: { systemMonitoringType: 'serviceops', field: 'memoryPercentage', serviceType: 'svc' } })
    await flushPromises()
    expect(mockChartApi).toHaveBeenCalled()
  })

  it('triggers fetchData for non-serviceops type', async () => {
    mockChartApi.mockResolvedValueOnce({ objectList: [{ createdTime: 1, serverProperties: { x: 100 } }] })
    const w = mount()
    await flushPromises()
    await w.setProps({ chartDetails: { systemMonitoringType: 'elastic', field: 'x' } })
    await flushPromises()
    expect(mockChartApi).toHaveBeenCalled()
  })
})
