import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { getDiscoveryProgressApi, stopDiscoveryServiceApi, successToast, errorToast, assetCiTitle } =
  vi.hoisted(() => ({
    getDiscoveryProgressApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
    stopDiscoveryServiceApi: vi.fn(() => Promise.resolve(true)),
    successToast: vi.fn(),
    errorToast: vi.fn(),
    assetCiTitle: vi.fn((hasAsset, hasCmdb) =>
      hasAsset && hasCmdb ? 'Asset/CI' : hasAsset ? 'Asset' : 'CI'
    ),
  }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/constants', () => ({ default: { ASSET: 'asset', CMDB: 'cmdb' } }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: { value: ['asset', 'cmdb'] } })),
}))
vi.mock('@ui', () => ({ successToast, errorToast }))
vi.mock('@/modules/asset-management/api/discovery-progress-api', () => ({
  getDiscoveryProgressApi,
  stopDiscoveryServiceApi,
}))
vi.mock('@/modules/asset-management/helpers/asset-ci-label.js', () => ({ assetCiTitle }))
vi.mock('@/modules/asset-management/helpers/asset-ci-label', () => ({ assetCiTitle }))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => `dt:${v}`) }))
vi.mock(
  '../../../../components/discovery-component/discovery-service/progress-history.vue',
  () => ({
    default: { name: 'ProgressHistory', template: '<div />' },
  })
)
vi.mock(
  '../../../../components/discovery-component/discovery-service/stop-discovery-service-btn.vue',
  () => ({
    default: { name: 'StopDiscoveryServiceBtn', template: '<div />' },
  })
)

import RunningTab from '../../../../components/discovery-component/discovery-service/running-tab.vue'

const mountIt = (props = { parentId: 5 }) =>
  shallowMount(RunningTab, { props, global: { plugins: [createPinia()] } })

describe('RunningTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    getDiscoveryProgressApi.mockResolvedValue({ items: [], total: 0 })
    stopDiscoveryServiceApi.mockResolvedValue(true)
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

  it('hasAssetModule is true when ASSET is in availableModules', () => {
    expect(mountIt().vm.hasAssetModule).toBe(true)
  })

  it('hasCmdbModule is true when CMDB is in availableModules', () => {
    expect(mountIt().vm.hasCmdbModule).toBe(true)
  })

  it('assetCiTitleValue uses assetCiTitle helper with both flags', () => {
    expect(mountIt().vm.assetCiTitleValue).toBe('Asset/CI')
    expect(assetCiTitle).toHaveBeenCalledWith(true, true)
  })

  it('onMounted fetches progress with statuses=[running] and parentId pollerId', async () => {
    mountIt({ parentId: 8 })
    await flushPromises()
    expect(getDiscoveryProgressApi).toHaveBeenCalledWith(
      { statuses: ['running'], pollerId: [8] },
      undefined,
      undefined
    )
  })

  it('passes [0] when parentId is undefined', async () => {
    mountIt({ parentId: undefined })
    await flushPromises()
    expect(getDiscoveryProgressApi).toHaveBeenCalledWith(
      { statuses: ['running'], pollerId: [0] },
      undefined,
      undefined
    )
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
    stopDiscoveryServiceApi.mockResolvedValueOnce(true)
    await wrapper.vm.handleStop()
    expect(stopDiscoveryServiceApi).toHaveBeenCalled()
    expect(successToast).toHaveBeenCalledWith('scan_stop_successfully')
  })

  it('handleStop calls errorToast when API returns falsy', async () => {
    const wrapper = mountIt()
    await flushPromises()
    stopDiscoveryServiceApi.mockResolvedValueOnce(false)
    await wrapper.vm.handleStop()
    expect(errorToast).toHaveBeenCalledWith('no_running_process')
  })
})

import { mount } from '@vue/test-utils'

describe('RunningTab rendered details', () => {
  const full = {
    networkName: 'Net1',
    networkScanType: 'full',
    scanPurpose: 'asset',
    networkScanStartDate: 1000,
    networkScanSubmittedBy: 7,
  }
  const mountFull = async (props = { parentId: 5 }, details = full) => {
    getDiscoveryProgressApi.mockResolvedValue({ items: details ? [details] : [] })
    const w = mount(RunningTab, {
      props,
      global: {
        stubs: {
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
          FlotoFormItemReadOnly: { template: '<div><slot /></div>' },
          FlotoTechnicianPicker: {
            name: 'FlotoTechnicianPicker',
            props: ['modelValue'],
            template: '<i />',
          },
          ProgressHistory: {
            name: 'ProgressHistory',
            props: ['parentId', 'item', 'assetCiTitle'],
            template: '<i />',
          },
          StopDiscoveryServiceBtn: {
            name: 'StopDiscoveryServiceBtn',
            props: ['handleStopDiscoveryService', 'disabled'],
            template: '<i />',
          },
        },
      },
    })
    await flushPromises()
    return w
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders scan details and passes title to progress history', async () => {
    const w = await mountFull()
    expect(w.text()).toContain('Net1')
    expect(w.text()).toContain('full')
    expect(w.text()).toContain('asset')
    expect(w.text()).toContain('dt:1000')
    expect(w.findComponent({ name: 'FlotoTechnicianPicker' }).props('modelValue')).toBe(7)
    expect(w.findComponent({ name: 'ProgressHistory' }).props('assetCiTitle')).toBe('Asset/CI')
  })

  it('renders placeholders for an otherwise empty scan', async () => {
    const w = await mountFull({ parentId: 5 }, { id: 1 })
    expect(w.text().split('---').length - 1).toBe(5)
    expect(w.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(false)
  })

  it('renders nothing but toolbar when no running scan', async () => {
    const w = await mountFull({ parentId: 0 }, null)
    expect(w.findComponent({ name: 'ProgressHistory' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'StopDiscoveryServiceBtn' }).props('disabled')).toBe(true)
  })

  it('shows stop button only for the root poller', async () => {
    const w = await mountFull({ parentId: 0 })
    expect(w.findComponent({ name: 'StopDiscoveryServiceBtn' }).exists()).toBe(true)
    const w2 = await mountFull({ parentId: 9 })
    expect(w2.findComponent({ name: 'StopDiscoveryServiceBtn' }).exists()).toBe(false)
  })

  it('refresh button refetches and bumps the history key', async () => {
    const w = await mountFull()
    getDiscoveryProgressApi.mockClear()
    await w.find('#refresh-btn, button').trigger('click')
    expect(getDiscoveryProgressApi).toHaveBeenCalledTimes(1)
    expect(w.vm.refreshCount).toBe(2)
  })

  it('stop button handler reports success toast', async () => {
    const w = await mountFull({ parentId: 0 })
    await w.findComponent({ name: 'StopDiscoveryServiceBtn' }).props('handleStopDiscoveryService')()
    expect(successToast).toHaveBeenCalledWith('scan_stop_successfully')
  })
})
