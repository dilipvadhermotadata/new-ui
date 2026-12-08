import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/filters/bytes', () => ({ default: vi.fn((v, u) => `${v}${u}`) }))

vi.mock('../serviceops-services-drawer.vue', () => ({
  default: { name: 'ServiceopsServicesDrawer', template: '<div />' },
}))

const mockGetApi = vi.fn()
vi.mock('../../../api/application-stability-monitoring', () => ({
  getApplicationStabilityMonitoringApi: (...args) => mockGetApi(...args),
}))

import ServiceopsTab from '../serviceops-tab.vue'

const stubs = {
  FlotoCrudContainer: {
    template:
      '<div><slot name="add-controls" :refreshList="rl" /><slot name="form" />' +
      '<slot name="id" :item="item" /><slot name="hostname" :item="item" />' +
      '<slot name="diskIO" :item="item" /><slot name="freeMemory" :item="item" />' +
      '<slot name="totalMemory" :item="item" /><slot name="freeDiskSize" :item="item" />' +
      '<slot name="totalDiskSize" :item="item" /><slot name="userCpuPercentage" :item="item" />' +
      '<slot name="idealCpuPercentage" :item="item" /><slot name="systemCpuPercentage" :item="item" />' +
      '<slot name="action" :item="item" /></div>',
    data() {
      return {
        rl: () => {},
        item: {
          id: 1, hostname: 'h', diskIO: 100, freeMemory: 200, totalMemory: 1000,
          freeDiskSize: 50, totalDiskSize: 500, userCpuPercentage: 50,
          idealCpuPercentage: 30, systemCpuPercentage: 20,
        },
      }
    },
  },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MButton: { template: '<button><slot /></button>' },
  MIcon: { template: '<i />' },
  MSwitch: { template: '<input type="checkbox" />' },
}

describe('ServiceopsTab', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    mockGetApi.mockResolvedValue({ items: [], total: 0 })
  })
  afterEach(() => vi.useRealTimers())

  const mount = () => shallowMount(ServiceopsTab, { props: { type: 'serviceops' }, global: { stubs } })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('tableColumns has 10 items', () => {
    const w = mount()
    expect(w.vm.$.setupState.tableColumns).toHaveLength(10)
  })

  it('getApplicationStabilityMonitoring with showHistory=false uses limit=1', async () => {
    const w = mount()
    await w.vm.$.setupState.getApplicationStabilityMonitoring(50, 0)
    expect(mockGetApi).toHaveBeenCalledWith('serviceops', 1, 0)
  })

  it('getApplicationStabilityMonitoring with showHistory=true uses limit', async () => {
    const w = mount()
    w.vm.$.setupState.showHistory = true
    await w.vm.$.setupState.getApplicationStabilityMonitoring(50, 0)
    expect(mockGetApi).toHaveBeenCalledWith('serviceops', 50, 0)
  })

  it('refresh calls listRef.refresh', () => {
    const w = mount()
    const refreshSpy = vi.fn()
    w.vm.$.setupState.listRef = { refresh: refreshSpy }
    w.vm.$.setupState.refresh()
    expect(refreshSpy).toHaveBeenCalled()
  })

  it('watcher on showHistory bumps renderCount after timeout', async () => {
    const w = mount()
    const initial = w.vm.$.setupState.renderCount
    w.vm.$.setupState.showHistory = true
    await flushPromises()
    vi.advanceTimersByTime(600)
    expect(w.vm.$.setupState.renderCount).toBeGreaterThan(initial)
  })
})
