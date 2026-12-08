import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { getDiscoveryProgressApi, stopPollerDiscoveryServiceApi, successToast, errorToast } =
  vi.hoisted(() => ({
    getDiscoveryProgressApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
    stopPollerDiscoveryServiceApi: vi.fn(() => Promise.resolve(true)),
    successToast: vi.fn(),
    errorToast: vi.fn(),
  }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@ui', () => ({ successToast, errorToast }))
vi.mock('@/modules/asset-management/api/discovery-progress-api', () => ({
  getDiscoveryProgressApi,
  stopPollerDiscoveryServiceApi,
}))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => `dt:${v}`) }))
vi.mock('../../../../components/discovery-component/discovery-service/progress-history.vue', () => ({
  default: { name: 'ProgressHistory', template: '<div />' },
}))
vi.mock('../../../../components/discovery-component/discovery-service/stop-discovery-service-btn.vue', () => ({
  default: { name: 'StopDiscoveryServiceBtn', template: '<div />' },
}))

import PendingTab from '../../../../components/discovery-component/discovery-service/pending-tab.vue'

const mountIt = (props = { parentId: 5 }) =>
  shallowMount(PendingTab, { props, global: { plugins: [createPinia()] } })

describe('PendingTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    getDiscoveryProgressApi.mockResolvedValue({ items: [], total: 0 })
    stopPollerDiscoveryServiceApi.mockResolvedValue(true)
  })

  it('renders without errors', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('details defaults to empty object', () => {
    expect(mountIt().vm.details).toEqual({})
  })

  it('refreshCount starts at 1', () => {
    expect(mountIt().vm.refreshCount).toBe(1)
  })

  it('onMounted fetches discovery progress with parentId in pollerId array', async () => {
    mountIt({ parentId: 7 })
    await flushPromises()
    expect(getDiscoveryProgressApi).toHaveBeenCalledWith(
      { statuses: ['pending'], pollerId: [7] },
      undefined,
      undefined
    )
  })

  it('passes [0] as pollerId when parentId is missing', async () => {
    mountIt({ parentId: undefined })
    await flushPromises()
    expect(getDiscoveryProgressApi).toHaveBeenCalledWith(
      { statuses: ['pending'], pollerId: [0] },
      undefined,
      undefined
    )
  })

  it('details populates from API response items[0]', async () => {
    getDiscoveryProgressApi.mockResolvedValueOnce({ items: [{ id: 99, networkName: 'Test' }] })
    const wrapper = mountIt()
    await flushPromises()
    expect(wrapper.vm.details).toEqual({ id: 99, networkName: 'Test' })
  })

  it('handleRefresh re-fetches and increments refreshCount', async () => {
    const wrapper = mountIt()
    await flushPromises()
    getDiscoveryProgressApi.mockClear()
    wrapper.vm.handleRefresh()
    expect(getDiscoveryProgressApi).toHaveBeenCalled()
    expect(wrapper.vm.refreshCount).toBe(2)
  })

  it('handleStop calls successToast when API returns truthy', async () => {
    const wrapper = mountIt()
    await flushPromises()
    wrapper.vm.details = { id: 42 }
    stopPollerDiscoveryServiceApi.mockResolvedValueOnce(true)
    await wrapper.vm.handleStop()
    expect(stopPollerDiscoveryServiceApi).toHaveBeenCalledWith(42)
    expect(successToast).toHaveBeenCalledWith('scan_stop_successfully')
    expect(errorToast).not.toHaveBeenCalled()
  })

  it('handleStop calls errorToast when API returns falsy', async () => {
    const wrapper = mountIt()
    await flushPromises()
    wrapper.vm.details = { id: 1 }
    stopPollerDiscoveryServiceApi.mockResolvedValueOnce(false)
    await wrapper.vm.handleStop()
    expect(errorToast).toHaveBeenCalledWith('no_running_process')
  })
})
