import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@ui', () => ({ errorToast: vi.fn(), successToast: vi.fn() }))
vi.mock(
  '@/modules/asset-management/components/discovery-component/discovery-service/stop-discovery-service-btn.vue',
  () => ({
    default: { name: 'StopDiscoveryServiceBtn', template: '<span/>' },
  })
)
vi.mock('@/modules/asset-management/api/agent-discovery-progress-api.js', () => ({
  getAgentDiscoveryProgressApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  stopAgentNetworkScanApi: vi.fn(() => Promise.resolve(true)),
}))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock(
  '@/modules/asset-management/components/discovery-component/agent-scan-history/agent-progress-history.vue',
  () => ({
    default: { name: 'AgentProgressHistory', template: '<span/>' },
  })
)

import { errorToast, successToast } from '@ui'
import {
  getAgentDiscoveryProgressApi,
  stopAgentNetworkScanApi,
} from '@/modules/asset-management/api/agent-discovery-progress-api.js'
import AgentRunningTab from '@/modules/asset-management/components/discovery-component/agent-scan-history/agent-running-tab.vue'

describe('AgentRunningTab', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentRunningTab, {
      props: { parentId: 0 },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('details defaults to empty object', () => {
    expect(wrapper.vm.details).toEqual({})
  })

  it('refreshCount starts at 1', () => {
    expect(wrapper.vm.refreshCount).toBe(1)
  })

  it('handleRefresh increments refreshCount', async () => {
    await wrapper.vm.handleRefresh()
    expect(wrapper.vm.refreshCount).toBe(2)
  })

  it('handleStop calls stopAgentNetworkScanApi', async () => {
    const { stopAgentNetworkScanApi } =
      await import('@/modules/asset-management/api/agent-discovery-progress-api.js')
    await wrapper.vm.handleStop()
    expect(stopAgentNetworkScanApi).toHaveBeenCalled()
  })
})

describe('AgentRunningTab with a running scan', () => {
  const running = {
    networkName: 'Scan 1',
    action: 'discover',
    networkScanStartDate: 1000,
    networkScanSubmittedBy: 4,
  }
  const build = async (props = {}, response = { items: [running] }) => {
    getAgentDiscoveryProgressApi.mockResolvedValue(response)
    const wrapper = mount(AgentRunningTab, { props, global: { plugins: [createPinia()] } })
    await flushPromises()
    return wrapper
  }

  beforeEach(() => vi.clearAllMocks())

  it('loads the running scan with the root poller on mount', async () => {
    const wrapper = await build({ parentId: undefined })
    expect(getAgentDiscoveryProgressApi).toHaveBeenCalledWith(
      { statuses: ['running'], pollerId: [0] },
      undefined,
      undefined
    )
    expect(wrapper.vm.$.setupState.details).toEqual(running)
  })

  it('scopes the request to the parent poller when given', async () => {
    await build({ parentId: 7 })
    expect(getAgentDiscoveryProgressApi.mock.calls[0][0].pollerId).toEqual([7])
  })

  it('renders the scan details, technician and history', async () => {
    const wrapper = await build()
    expect(wrapper.text()).toContain('Scan 1')
    expect(wrapper.text()).toContain('discover')
    expect(wrapper.text()).toContain('1000')
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'AgentProgressHistory' }).exists()).toBe(true)
  })

  it('shows placeholders for missing fields', async () => {
    const wrapper = await build({}, { items: [{ foo: 1 }] })
    expect(wrapper.text().match(/---/g)).toHaveLength(4)
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(false)
  })

  it('falls back to empty details and hides the detail panel when nothing runs', async () => {
    const wrapper = await build({}, { items: [] })
    expect(wrapper.vm.$.setupState.details).toEqual({})
    expect(wrapper.findComponent({ name: 'AgentProgressHistory' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'StopDiscoveryServiceBtn' }).attributes('disabled')).toBe(
      'true'
    )
  })

  it('hides the stop button when a parent poller is set', async () => {
    const wrapper = await build({ parentId: 3 })
    expect(wrapper.findComponent({ name: 'StopDiscoveryServiceBtn' }).exists()).toBe(false)
  })

  it('refresh button reloads data and remounts the history', async () => {
    const wrapper = await build()
    getAgentDiscoveryProgressApi.mockClear()
    await wrapper.find('#refresh-btn').trigger('click')
    await flushPromises()
    expect(getAgentDiscoveryProgressApi).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.$.setupState.refreshCount).toBe(2)
  })

  it('stop shows a success toast when a scan was stopped', async () => {
    const wrapper = await build()
    stopAgentNetworkScanApi.mockResolvedValueOnce(true)
    await wrapper.vm.$.setupState.handleStop()
    expect(successToast).toHaveBeenCalledWith('scan_stop_successfully')
    expect(errorToast).not.toHaveBeenCalled()
  })

  it('stop shows an error toast when nothing was running', async () => {
    const wrapper = await build()
    stopAgentNetworkScanApi.mockResolvedValueOnce(false)
    await wrapper.vm.$.setupState.handleStop()
    expect(errorToast).toHaveBeenCalledWith('no_running_process')
    expect(successToast).not.toHaveBeenCalled()
  })
})
